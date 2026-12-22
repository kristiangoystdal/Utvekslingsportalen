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

  it("merges study programme variants", () => {
    const out = normalizeExchanges({
      a: { study: "Psykologi (Bachelor)" },
      b: { study: "psykologi bachelor" },
      c: { study: "Lektor 8–13" },
      d: { study: "Industriell økonomi" },
      e: { study: "Industriell økonomi" },
      f: { study: "Industriell Økonomi" },
    });
    expect(out.b.study).toBe("Psykologi (Bachelor)");
    expect(out.c.study).toBe("Lektor 8-13");
    expect(out.f.study).toBe("Industriell økonomi");
  });

  it("leaves real split exchanges alone", () => {
    const out = normalizeExchanges({ a: { sameUniversity: false, secondUniversity: "X" } });
    expect(out.a.sameUniversity).toBe(false);
  });
});
