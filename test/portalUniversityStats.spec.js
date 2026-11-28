import { describe, it, expect } from "vitest";
import { countPortalExchanges } from "../src/js/portalUniversityStats.js";

const exchanges = {
  a: { country: "Denmark", university: "KU", sameUniversity: true },
  b: { country: "Denmark", university: "KU", sameUniversity: true },
  c: {
    country: "Sweden", university: "LU", sameUniversity: false,
    secondCountry: "Denmark", secondUniversity: "KU",
  },
  d: { country: "Denmark", university: "KU", sameUniversity: false, secondCountry: "null", secondUniversity: "null" },
};
const courses = {
  a: { Høst: { x: {}, y: {} }, Vår: [{}, null, {}] },
  c: { Høst: { x: {} }, Vår: { y: {}, z: {} } },
  d: { Sommer: { x: {} } },
};

describe("countPortalExchanges", () => {
  it("counts exchanges with courses and their course swaps", () => {
    // a: 2 + 2, b: no courses (skipped), c: spring part at KU (2), d: summer only (1)
    expect(countPortalExchanges(exchanges, courses, "Denmark", "KU")).toEqual({ exchanges: 3, courses: 7 });
  });

  it("gives autumn of a split exchange to the first university", () => {
    expect(countPortalExchanges(exchanges, courses, "Sweden", "LU")).toEqual({ exchanges: 1, courses: 1 });
  });

  it("handles empty data", () => {
    expect(countPortalExchanges(null, null, "Denmark", "KU")).toEqual({ exchanges: 0, courses: 0 });
  });
});
