import { describe, it, expect, vi, beforeEach } from "vitest";

const auth = { currentUser: null, authStateReady: async () => {} };
const get = vi.fn();
vi.mock("firebase/auth", () => ({ getAuth: () => auth }));
vi.mock("firebase/database", () => ({ getDatabase: () => ({}), ref: () => ({}), child: () => ({}), get }));

const { getExchangesData, refreshExchangesData, clearCachedExchanges } = await import("../src/js/exchangesCache.js");

const fromDatabase = { exists: () => true, val: () => ({ db: { university: "Database" } }) };
const respond = (body) => vi.fn(async () => ({ ok: true, json: async () => body }));

describe("public data snapshot", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    auth.currentUser = null;
    get.mockReset().mockResolvedValue(fromDatabase);
    vi.stubGlobal("fetch", respond({ snap: { university: "Snapshot" } }));
  });

  it("serves visitors from the snapshot and remembers it", async () => {
    expect(Object.keys(await getExchangesData())).toEqual(["snap"]);
    expect(Object.keys(await getExchangesData())).toEqual(["snap"]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(get).not.toHaveBeenCalled();
  });

  it("reads the database for logged-in users", async () => {
    await getExchangesData();
    auth.currentUser = { uid: "a" };
    expect(Object.keys(await getExchangesData())).toEqual(["db"]);
  });

  it("falls back to the database without a snapshot", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => { throw new SyntaxError("html"); } })));
    expect(Object.keys(await getExchangesData())).toEqual(["db"]);
  });

  it("refreshes from the database", async () => {
    expect(Object.keys(await refreshExchangesData())).toEqual(["db"]);
  });

  it("forgets the stored snapshot when the cache is cleared", async () => {
    await getExchangesData();
    clearCachedExchanges();
    await getExchangesData();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
