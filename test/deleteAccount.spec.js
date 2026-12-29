import { describe, it, expect, vi, beforeEach } from "vitest";

const update = vi.fn();
const deleteUser = vi.fn();
vi.mock("firebase/auth", () => ({ deleteUser }));
const deleteObject = vi.fn();
vi.mock("firebase/storage", () => ({
  ref: (_, path) => path,
  listAll: async (path) => ({ items: [`${path}/a.pdf`] }),
  deleteObject,
}));
vi.mock("firebase/database", () => ({ ref: () => "root", update }));
vi.mock("../src/js/experiencesCache", () => ({ getUserExperiences: async () => ({ e1: {} }) }));
vi.mock("../src/js/exchangesCache", () => ({ clearCachedExchanges: () => {} }));
vi.mock("../src/js/coursesCache", () => ({ clearCachedCourses: () => {} }));

const { deleteAccount } = await import("../src/js/deleteAccount.js");
const user = (age) => ({ uid: "u1", metadata: { lastSignInTime: new Date(Date.now() - age).toUTCString() } });

describe("deleteAccount", () => {
  beforeEach(() => vi.clearAllMocks());

  it("changes nothing when the login is old", async () => {
    expect(await deleteAccount({}, user(60 * 60 * 1000))).toBe("reauth");
    expect(update).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("removes the user's content and login", async () => {
    expect(await deleteAccount({}, user(1000))).toBe("deleted");
    expect(Object.keys(update.mock.calls[0][1]).sort()).toEqual(
      ["courses/u1", "exchanges/u1", "experiences/e1", "uploads/u1", "users/u1"]
    );
    expect(deleteUser).toHaveBeenCalled();
    expect(deleteObject).toHaveBeenCalledWith("uploads/u1/a.pdf");
  });

  it("keeps the account if a file cannot be removed", async () => {
    deleteObject.mockRejectedValueOnce(new Error("offline"));
    await expect(deleteAccount({}, user(1000))).rejects.toThrow("offline");
    expect(update).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });
});
