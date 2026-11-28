import { describe, it, expect } from "vitest";
import {
  CURRENCIES,
  defaultCurrency,
  validateHousing,
  normalizeHousing,
  median,
  rentSummary,
} from "../src/js/housing.js";

describe("defaultCurrency", () => {
  it("uses the local currency, empty when unknown", () => {
    expect(defaultCurrency("PT")).toBe("EUR");
    expect(defaultCurrency("DK")).toBe("DKK");
    expect(defaultCurrency("XX")).toBe("");
    expect(CURRENCIES.slice(0, 3)).toEqual(["EUR", "USD", "NOK"]);
    expect(new Set(CURRENCIES).size).toBe(CURRENCIES.length);
  });
});

describe("validateHousing", () => {
  it("accepts an empty form and whole positive rents", () => {
    expect(validateHousing({})).toEqual({});
    expect(validateHousing({ rent: "", type: "" })).toEqual({});
    expect(validateHousing({ rent: 650, currency: "EUR" })).toEqual({});
    expect(validateHousing({ rent: "650", currency: "EUR", type: "studentHousing", foundVia: "university" })).toEqual({});
  });

  it("rejects zero, negative, decimal and absurd rents", () => {
    for (const rent of [0, -5, 12.5, "abc", 99_000_000]) {
      expect(validateHousing({ rent, currency: "EUR" }).rent, String(rent)).toBe("rentInvalid");
    }
  });

  it("needs a known currency with a rent", () => {
    expect(validateHousing({ rent: 650 }).currency).toBe("currencyRequired");
    expect(validateHousing({ rent: 650, currency: "XYZ" }).currency).toBe("currencyRequired");
  });

  it("rejects unknown types", () => {
    expect(validateHousing({ type: "castle" }).type).toBe("invalid");
    expect(validateHousing({ foundVia: "magic" }).foundVia).toBe("invalid");
  });
});

describe("normalizeHousing", () => {
  it("returns null when nothing is filled in, so old data stays unchanged", () => {
    expect(normalizeHousing({})).toBeNull();
    expect(normalizeHousing({ rent: "", currency: "EUR", type: "", foundVia: null })).toBeNull();
  });

  it("keeps only filled fields and stores rent as a number", () => {
    expect(normalizeHousing({ rent: "650", currency: "EUR", type: "", foundVia: "friends" }))
      .toEqual({ rent: 650, currency: "EUR", foundVia: "friends" });
    expect(normalizeHousing({ type: "homestay", currency: "EUR" })).toEqual({ type: "homestay" });
  });
});

describe("rentSummary", () => {
  const exp = (rent, currency, extra = {}) => ({
    country: "Portugal", university: "Instituto Superior Técnico", housing: { rent, currency }, ...extra,
  });

  it("needs at least three rents in the same currency", () => {
    const two = { a: exp(500, "EUR"), b: exp(700, "EUR") };
    expect(rentSummary(two, "Portugal", "Instituto Superior Técnico")).toEqual([]);
    const three = { ...two, c: exp(600, "EUR"), d: exp(9000, "NOK") };
    expect(rentSummary(three, "Portugal", "Instituto Superior Técnico")).toEqual([{ currency: "EUR", median: 600, count: 3 }]);
  });

  it("ignores other universities, old experiences without housing and hidden ones", () => {
    const data = {
      a: exp(500, "EUR"), b: exp(600, "EUR"), c: exp(700, "EUR"),
      d: { country: "Portugal", university: "Instituto Superior Técnico" },
      e: exp(9999, "EUR", { university: "Universidade de Lisboa" }),
      f: exp(9999, "EUR", { status: "hidden" }),
    };
    expect(rentSummary(data, "Portugal", "Instituto Superior Técnico")).toEqual([{ currency: "EUR", median: 600, count: 3 }]);
  });

  it("computes the median for even counts", () => {
    expect(median([400, 800, 600, 500])).toBe(550);
    expect(median([1])).toBe(1);
  });
});

import { housingFacts } from "../src/js/housing.js";

describe("housingFacts", () => {
  const t = (key, params) => (params ? `${key}:${JSON.stringify(params)}` : key);

  it("formats rent, type and where it was found", () => {
    const rows = housingFacts({ rent: 1250, currency: "EUR", type: "studentHousing", foundVia: "university" }, t, "nb-NO");
    expect(rows.map((r) => r.key)).toEqual(["rent", "type", "foundVia"]);
    expect(rows[0].value).toContain('"currency":"EUR"');
    expect(rows[0].value).toContain("1 250");
    expect(rows[1].value).toBe("experiences.housingInfo.types.studentHousing");
  });

  it("skips missing and unknown values", () => {
    expect(housingFacts(null, t)).toEqual([]);
    expect(housingFacts({ type: "castle", currency: "EUR" }, t)).toEqual([]);
    expect(housingFacts({ rent: 500 }, t)).toEqual([]);
  });
});
