import { describe, it, expect } from "vitest";
import { normalizeExchanges } from "../src/js/normalizeExchanges.js";
import universities from "../src/data/universities.json";

describe("normalizeExchanges", () => {
  it("maps known spellings to names that exist in universities.json", () => {
    const out = normalizeExchanges({
      a: { country: "Spain", university: "Universidad Politécnica de Valencia" },
      b: { country: "India", university: "Indian Institute of Technology Madras" },
    });
    expect(universities.universities.Spain[out.a.university]).toBeDefined();
    expect(universities.universities.India[out.b.university]).toBeDefined();
  });

  it("treats a split exchange without a second university as a single one", () => {
    const out = normalizeExchanges({ a: { sameUniversity: false, secondUniversity: undefined } });
    expect(out.a.sameUniversity).toBe(true);
  });

  it("leaves real split exchanges alone", () => {
    const out = normalizeExchanges({ a: { sameUniversity: false, secondUniversity: "X" } });
    expect(out.a.sameUniversity).toBe(false);
  });
});
