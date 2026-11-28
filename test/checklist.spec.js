import { describe, it, expect } from "vitest";
import { CHECKLIST_ITEMS, CHECKLIST_KEY, loadChecked, saveChecked } from "../src/js/checklist.js";
import officialLinks from "../src/data/officialLinks.json";
import no from "../src/languages/no/beforeYouGo.json";
import en from "../src/languages/en/beforeYouGo.json";

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    data,
  };
}

describe("official links", () => {
  it("are https and have a name and check date", () => {
    for (const [id, link] of Object.entries(officialLinks.links)) {
      expect(link.url, id).toMatch(/^https:\/\//);
      expect(link.name, id).toBeTruthy();
      expect(link.checkedAt, id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("cover every link the checklist uses", () => {
    for (const item of CHECKLIST_ITEMS) {
      for (const id of item.links || []) expect(officialLinks.links[id], `${item.id} -> ${id}`).toBeDefined();
    }
  });
});

describe("checklist texts", () => {
  it("exist in both languages for every item", () => {
    for (const item of CHECKLIST_ITEMS) {
      for (const lang of [no, en]) {
        expect(lang.items[item.id]?.title, item.id).toBeTruthy();
        expect(lang.items[item.id]?.text, item.id).toBeTruthy();
      }
    }
  });

  it("contain no amounts or dates that could go out of date", () => {
    const text = JSON.stringify([no.items, en.items]);
    expect(text).not.toMatch(/\d/);
  });
});

describe("checklist storage", () => {
  it("round-trips ticked items", () => {
    const storage = memoryStorage();
    saveChecked(["visa", "funding", "visa"], storage);
    expect(loadChecked(storage)).toEqual(["visa", "funding"]);
  });

  it("ignores unknown ids and broken data", () => {
    expect(loadChecked(memoryStorage({ [CHECKLIST_KEY]: '["visa","removed-item"]' }))).toEqual(["visa"]);
    expect(loadChecked(memoryStorage({ [CHECKLIST_KEY]: "not json" }))).toEqual([]);
    expect(loadChecked(memoryStorage())).toEqual([]);
  });
});
