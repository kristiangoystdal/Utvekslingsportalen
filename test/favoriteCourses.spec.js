import { describe, it, expect, vi } from "vitest";

const get = vi.fn();
const set = vi.fn();
vi.mock("firebase/database", () => ({ ref: (_, p) => p, get, set }));

const { fetchFavoriteCourses, storeFavoriteCourses } = await import("../src/js/favoriteCourses.js");

describe("favorite courses", () => {
  it("returns an empty list when nothing is stored", async () => {
    get.mockResolvedValue({ val: () => null });
    expect(await fetchFavoriteCourses({}, "u1")).toEqual([]);
  });

  it("adds the stored key", async () => {
    get.mockResolvedValue({ val: () => ({ abc: { courseCode: "A1" } }) });
    expect(await fetchFavoriteCourses({}, "u1", "courseKey")).toEqual([{ courseKey: "abc", courseCode: "A1" }]);
  });

  it("stores a list by index", async () => {
    await storeFavoriteCourses({}, "u1", [{ courseCode: "A1" }]);
    expect(set).toHaveBeenCalledWith("users/u1/favoriteCourses", { 0: { courseCode: "A1" } });
  });
});
