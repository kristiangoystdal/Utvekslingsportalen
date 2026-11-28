import { describe, it, expect } from "vitest";
import {
  combineEntries,
  invertMapping,
  universityStats,
  institutionBreakdown,
  loadDbhData,
} from "../../src/js/dbhStats.js";

const mapping = {
  "SE|Stockholms universitet": { country: "Sweden", university: "Stockholms universitet" },
  "SE|Stockholms Universitet": { country: "Sweden", university: "Stockholms universitet" },
  "BE|KU Leuven": { country: "Belgium", university: "KU Leuven" },
  "BE|Belgia": null,
};

const data = {
  mapping,
  byPortalUniversity: invertMapping(mapping),
  stats: {
    years: [2021, 2022],
    institutions: {
      NTNU: { name: "NTNU-navn", inPortal: true },
      UiO: { name: "UiO-navn", inPortal: true },
      "8208": { name: "VID", inPortal: false },
    },
    scopes: {
      all: {
        universities: {
          "SE|Stockholms universitet": [40, 0, 30],
          "SE|Stockholms Universitet": [12, 12, 0],
          "BE|KU Leuven": [null, null, null],
        },
      },
      NTNU: { universities: { "SE|Stockholms universitet": [25, null, 22] } },
      UiO: { universities: { "SE|Stockholms universitet": [15, 9, 6] } },
      "8208": { universities: { "SE|Stockholms Universitet": [null, null, null] } },
    },
  },
};

describe("combineEntries", () => {
  it("keeps all-hidden values hidden instead of turning them into 0", () => {
    expect(combineEntries([[null, null]])).toEqual([
      { value: null, atLeast: false },
      { value: null, atLeast: false },
    ]);
  });

  it("adds visible parts and marks the sum as a lower bound when a part is hidden", () => {
    expect(combineEntries([[40, 10], [null, 5]])).toEqual([
      { value: 40, atLeast: true },
      { value: 15, atLeast: false },
    ]);
  });

  it("treats a missing entry as none, not hidden", () => {
    expect(combineEntries([[7], null], 1)).toEqual([{ value: 7, atLeast: false }]);
  });

  it("keeps real zeros visible", () => {
    expect(combineEntries([[0, 0]])).toEqual([
      { value: 0, atLeast: false },
      { value: 0, atLeast: false },
    ]);
  });
});

describe("universityStats", () => {
  it("combines every DBH spelling mapped to the portal university", () => {
    const s = universityStats(data, "Sweden", "Stockholms universitet");
    expect(s.keys).toHaveLength(2);
    expect(s.total).toEqual({ value: 52, atLeast: false });
    expect(s.years).toEqual([
      { year: 2021, value: 12, atLeast: false },
      { year: 2022, value: 30, atLeast: false },
    ]);
  });

  it("marks a combined value as a lower bound when one spelling is hidden", () => {
    const hidden = structuredClone(data);
    hidden.stats.scopes.all.universities["SE|Stockholms Universitet"] = [null, null, 0];
    const s = universityStats(hidden, "Sweden", "Stockholms universitet");
    expect(s.total).toEqual({ value: 40, atLeast: true });
    expect(s.years[0]).toEqual({ year: 2021, value: null, atLeast: false });
    expect(s.years[1]).toEqual({ year: 2022, value: 30, atLeast: false });
  });

  it("returns hidden numbers for a mapped university with only small counts", () => {
    const s = universityStats(data, "Belgium", "KU Leuven");
    expect(s.total.value).toBeNull();
    expect(s.years.every((y) => y.value === null)).toBe(true);
  });

  it("returns null when the university has no DBH match", () => {
    expect(universityStats(data, "Belgium", "Universiteit Gent")).toBeNull();
  });
});

describe("institutionBreakdown", () => {
  it("sorts visible institutions and counts hidden ones separately", () => {
    const keys = data.byPortalUniversity["Sweden|Stockholms universitet"];
    const { visible, hidden } = institutionBreakdown(data, keys);
    expect(visible.map((v) => [v.key, v.value])).toEqual([["NTNU", 25], ["UiO", 15]]);
    expect(hidden).toBe(1);
  });
});

describe("real data files", () => {
  it("load and map to stats entries", async () => {
    const real = await loadDbhData();
    expect(real.stats.source.license).toMatch(/NLOD/);
    expect(real.stats.fetchedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const ku = universityStats(real, "Denmark", "Københavns Universitet");
    expect(ku.total.value).toBeGreaterThan(0);
  });
});

import { topUniversities, topCountries, institutionOptions, destinationCounts } from "../../src/js/dbhStats.js";

describe("statistics helpers", () => {
  const stats = {
    years: [2021],
    countryNames: { SE: "Sverige", BE: "Belgia", DK: "Danmark" },
    institutions: {
      UiO: { name: "Universitetet i Oslo", inPortal: true },
      NTNU: { name: "NTNU-navn", inPortal: true },
      "8208": { name: "VID", inPortal: false },
      "8254": { name: "Dansekunst", inPortal: false },
    },
    scopes: {
      all: {
        total: [200, 200],
        countries: { SE: [100, 100], BE: [null, null], DK: [60, 60] },
        universities: {
          "SE|Stockholms universitet": [50, 50],
          "SE|Stockholms Universitet": [30, 30],
          "SE|Lunds universitet": [70, 70],
          "DK|Unmapped College": [60, 60],
          "BE|KU Leuven": [null, null],
        },
      },
      NTNU: {
        total: [40, 40],
        countries: { SE: [40, 40] },
        universities: { "SE|Stockholms Universitet": [null, null], "SE|Lunds universitet": [38, 38] },
      },
      UiO: { total: [5, 5], countries: {}, universities: {} },
      "8208": { total: [3, 3], countries: {}, universities: {} },
      "8254": { total: [null, null], countries: {}, universities: {} },
    },
  };
  const m = {
    "SE|Stockholms universitet": { country: "Sweden", university: "Stockholms universitet" },
    "SE|Stockholms Universitet": { country: "Sweden", university: "Stockholms universitet" },
    "SE|Lunds universitet": { country: "Sweden", university: "Lunds universitet" },
    "BE|KU Leuven": { country: "Belgium", university: "KU Leuven" },
  };
  const d = { stats, mapping: m, byPortalUniversity: invertMapping(m) };

  it("combines spellings, keeps unmapped names and drops hidden totals", () => {
    const top = topUniversities(d, "all", 10);
    expect(top.map((t) => [t.dbhName, t.value, !!t.portal])).toEqual([
      ["Stockholms universitet", 80, true],
      ["Lunds universitet", 70, true],
      ["Unmapped College", 60, false],
    ]);
  });

  it("treats a spelling missing from a scope as 0 and a hidden one as a lower bound", () => {
    const top = topUniversities(d, "NTNU", 10);
    expect(top).toHaveLength(1);
    expect(top[0]).toMatchObject({ dbhName: "Lunds universitet", value: 38, atLeast: false });
  });

  it("ranks countries from the country query and skips hidden ones", () => {
    expect(topCountries(d, "all").map((c) => [c.countryCode, c.value])).toEqual([["SE", 100], ["DK", 60]]);
  });

  it("lists portal institutions first and leaves out empty or hidden ones", () => {
    expect(institutionOptions(d).map((o) => o.key)).toEqual(["NTNU", "UiO", "8208"]);
  });

  it("counts destinations with hidden rows as visited", () => {
    expect(destinationCounts(d, "all")).toEqual({ countries: 3, universities: 5 });
  });
});
