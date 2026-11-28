import { describe, it, expect } from "vitest";
import {
  YEARS,
  buildQuery,
  buildQueryPlan,
  parseCount,
  isNonInstitution,
  universityKey,
  validateRows,
  assembleStats,
  validateStats,
  DbhDataError,
} from "../../scripts/dbh/exchangeStats.js";

const PORTAL = { NTNU: ["1150"], INN: ["1177", "0264"] };

function row(fields) {
  return { "Antall kvinner": "0", "Antall menn": "0", ...fields };
}

function query(scope, level, byYear, byInstitution = false) {
  return { id: `${scope}:${level}:${byYear ? "year" : "period"}`, scope, level, byYear, byInstitution };
}

const uni = (name, cc, land, total, extra = {}) =>
  row({ Utvekslingsinstitusjon: name, Landkode: cc, Land: land, "Antall totalt": total, ...extra });

// Minimal results for scope "all" plus one per-institution query.
function baseResults() {
  return [
    { query: query("all", "total", false), rows: [row({ Type: "NORSK", "Antall totalt": "100" })] },
    {
      query: query("all", "total", true),
      rows: YEARS.map((y) => row({ Type: "NORSK", Årstall: y, "Antall totalt": "20" })),
    },
    {
      query: query("all", "country", false),
      rows: [row({ Landkode: "BE", Land: "Belgia", "Antall totalt": "40" })],
    },
    {
      query: query("all", "university", false),
      rows: [
        uni("KU Leuven", "BE", "Belgia", "37"),
        uni("Ghent University", "BE", "Belgia", "0"),
        uni("Belgia", "BE", "Belgia", "3"),
        uni("Ukjent", "BE", "Belgia", "0"),
      ],
    },
    {
      query: query("all", "university", true),
      rows: [
        uni("KU Leuven", "BE", "Belgia", "30", { Årstall: "2024" }),
        uni("KU Leuven", "BE", "Belgia", "0", { Årstall: "2025" }),
      ],
    },
    {
      query: query("perInstitution", "total", false, true),
      rows: [
        row({ Institusjonskode: "1150", Institusjonsnavn: "NTNU-navn", "Antall totalt": "60" }),
        row({ Institusjonskode: "8208", Institusjonsnavn: "VID", "Antall totalt": "0" }),
        row({ Institusjonskode: "0264", Institusjonsnavn: "Høgskolen i Innlandet", "Antall totalt": "5" }),
        row({ Institusjonskode: "1177", Institusjonsnavn: "Universitetet i Innlandet", "Antall totalt": "2" }),
      ],
    },
    { query: query("INN", "total", false), rows: [row({ Type: "NORSK", "Antall totalt": "7" })] },
  ];
}

describe("parseCount", () => {
  it("parses numbers", () => {
    expect(parseCount("12")).toBe(12);
    expect(parseCount(" 3 ")).toBe(3);
  });

  it("treats 0 as hidden (null), never as zero", () => {
    expect(parseCount("0")).toBeNull();
  });

  it("rejects values that are not counts", () => {
    expect(() => parseCount("")).toThrow(DbhDataError);
    expect(() => parseCount(null)).toThrow(DbhDataError);
    expect(() => parseCount("-1")).toThrow(DbhDataError);
    expect(() => parseCount("1.5")).toThrow(DbhDataError);
  });
});

describe("non-institution rows", () => {
  it("detects country names and Ukjent", () => {
    expect(isNonInstitution(uni("Belgia", "BE", "Belgia", "3"))).toBe(true);
    expect(isNonInstitution(uni(" belgia ", "BE", "Belgia", "3"))).toBe(true);
    expect(isNonInstitution(uni("Ukjent", "BE", "Belgia", "3"))).toBe(true);
    expect(isNonInstitution(uni("KU Leuven", "BE", "Belgia", "3"))).toBe(false);
  });

  it("builds keys from country code and trimmed name", () => {
    expect(universityKey(uni("  KU   Leuven ", "BE", "Belgia", "3"))).toBe("BE|KU Leuven");
  });
});

describe("query plan", () => {
  it("always filters on 2021–2025 and outgoing students", () => {
    const body = buildQuery({ groupBy: ["Landkode"] });
    expect(body.tabell_id).toBe(142);
    expect(body.filter[0]).toEqual({
      variabel: "Årstall",
      selection: { filter: "item", values: ["2021", "2022", "2023", "2024", "2025"] },
    });
    expect(body.filter[1].selection.values).toEqual(["NORSK"]);
    expect(YEARS).not.toContain("2026");
  });

  it("uses a separate query for every total instead of summing", () => {
    const plan = buildQueryPlan(PORTAL);
    const ids = plan.map((q) => q.id);
    expect(ids).toContain("all:total:period");
    expect(ids).toContain("all:country:period");
    expect(ids).toContain("all:university:period");
    expect(ids).toContain("perInstitution:university:year");
    expect(plan.find((q) => q.id === "all:total:period").body.groupBy).toEqual(["Type"]);
  });

  it("queries merged institutions together so DBH aggregates them", () => {
    const inn = buildQueryPlan(PORTAL).filter((q) => q.scope === "INN");
    expect(inn).toHaveLength(6);
    for (const q of inn) {
      expect(q.body.groupBy).not.toContain("Institusjonskode");
      expect(q.body.filter[2]).toEqual({
        variabel: "Institusjonskode",
        selection: { filter: "item", values: ["1177", "0264"] },
      });
    }
  });
});

describe("validateRows", () => {
  it("rejects empty and malformed answers", () => {
    const q = query("all", "country", false);
    expect(() => validateRows([], q)).toThrow(/tomt svar/);
    expect(() => validateRows({ error: "x" }, q)).toThrow(/ikke en liste/);
    expect(() => validateRows([row({ Landkode: "BE", "Antall totalt": "4" })], q)).toThrow(/"Land"/);
  });

  it("rejects years outside 2021–2025", () => {
    const q = query("all", "total", true);
    expect(() => validateRows([row({ Type: "NORSK", Årstall: "2026", "Antall totalt": "4" })], q))
      .toThrow(/2026/);
  });
});

describe("assembleStats", () => {
  const stats = assembleStats(baseResults(), { fetchedAt: "2026-11-28", portalInstitutions: PORTAL });

  it("stores source, license and fetch date", () => {
    expect(stats.fetchedAt).toBe("2026-11-28");
    expect(stats.source.name).toBe("DBH, HK-dir");
    expect(stats.source.license).toMatch(/NLOD/);
  });

  it("keeps hidden counts as null", () => {
    expect(stats.scopes.all.universities["BE|Ghent University"][0]).toBeNull();
    expect(stats.scopes["8208"].total[0]).toBeNull();
  });

  it("takes totals from the total query, not from summing rows", () => {
    // Universities in BE add up to 37 + hidden, the country query says 40.
    expect(stats.scopes.all.countries.BE[0]).toBe(40);
    // Yearly values for KU Leuven are 30 + hidden; the period value is 37.
    const leuven = stats.scopes.all.universities["BE|KU Leuven"];
    expect(leuven[0]).toBe(37);
    expect(leuven[YEARS.indexOf("2024") + 1]).toBe(30);
    expect(leuven[YEARS.indexOf("2025") + 1]).toBeNull();
  });

  it("stores years without a DBH row as 0 (none), not hidden", () => {
    const leuven = stats.scopes.all.universities["BE|KU Leuven"];
    expect(leuven[YEARS.indexOf("2021") + 1]).toBe(0);
    // Period total query gave a row, year query gave none for Ghent.
    expect(stats.scopes.all.universities["BE|Ghent University"].slice(1)).toEqual([0, 0, 0, 0, 0]);
  });

  it("does not serialize internal bookkeeping", () => {
    expect(JSON.parse(JSON.stringify(stats.scopes.all.universities["BE|KU Leuven"])))
      .toEqual(stats.scopes.all.universities["BE|KU Leuven"]);
    expect(JSON.stringify(stats.scopes.all.universities["BE|KU Leuven"])).not.toMatch(/filled/);
  });

  it("leaves country names and Ukjent out of the university list", () => {
    expect(Object.keys(stats.scopes.all.universities)).toEqual([
      "BE|Ghent University",
      "BE|KU Leuven",
    ]);
  });

  it("maps codes to portal keys and merges INN", () => {
    expect(stats.scopes.NTNU.total[0]).toBe(60);
    expect(stats.institutions.NTNU).toMatchObject({ codes: ["1150"], inPortal: true });
    expect(stats.institutions["8208"]).toMatchObject({ name: "VID", inPortal: false });
    // INN comes from its own aggregated query (7), not 5 + 2 from single codes.
    expect(stats.scopes.INN.total[0]).toBe(7);
    expect(stats.scopes["0264"]).toBeUndefined();
    expect(stats.scopes["1177"]).toBeUndefined();
    expect(stats.institutions.INN).toMatchObject({
      name: "Universitetet i Innlandet",
      codes: ["1177", "0264"],
      includes: ["Høgskolen i Innlandet"],
    });
  });

  it("fails on duplicate rows instead of overwriting", () => {
    const results = baseResults();
    results[2].rows.push(results[2].rows[0]);
    expect(() => assembleStats(results, { fetchedAt: "x", portalInstitutions: PORTAL }))
      .toThrow(/to ganger/);
  });
});

describe("validateStats", () => {
  function fullStats(total) {
    const universities = {};
    for (let i = 0; i < 150; i++) universities[`BE|Uni ${i}`] = [5, 1, 1, 1, 1, 1];
    const scopes = { all: { total: [total, 1, 1, 1, 1, 1], countries: {}, universities } };
    for (const key of ["NTNU", "UiO", "UiB", "UiT", "UiS", "UiA", "NMBU", "Nord", "OsloMet",
      "USN", "INN", "HVL", "HiØ", "NHH", "BI", "Kristiania"]) {
      scopes[key] = { total: [1, 1, 1, 1, 1, 1], countries: {}, universities: {} };
    }
    return { scopes };
  }

  it("accepts a normal file", () => {
    expect(() => validateStats(fullStats(1000), fullStats(900))).not.toThrow();
  });

  it("refuses a large drop compared with the previous file", () => {
    expect(() => validateStats(fullStats(400), fullStats(1000))).toThrow(/falt/);
    expect(() => validateStats(fullStats(400), fullStats(1000), { maxDrop: 1 })).not.toThrow();
  });

  it("refuses missing years and missing portal institutions", () => {
    const missingYear = fullStats(1000);
    missingYear.scopes.all.total[3] = null;
    expect(() => validateStats(missingYear)).toThrow(/2023/);

    const missingInn = fullStats(1000);
    delete missingInn.scopes.INN;
    expect(() => validateStats(missingInn)).toThrow(/INN/);
  });
});
