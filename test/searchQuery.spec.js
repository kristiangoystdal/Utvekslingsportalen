import { describe, it, expect } from "vitest";
import { parseSearch } from "../src/js/searchQuery.js";

const countryLabels = new Map([
  ["italia", "Italia"],
  ["italy", "Italia"],
  ["south korea", "Sør-Korea"],
  ["sør-korea", "Sør-Korea"],
  ["usa", "USA"],
]);
const suggestions = [
  { label: "Italia", field: "country" },
  { label: "University of Queensland", field: "university" },
  { label: "Elektronisk systemdesign og innovasjon", field: "text" },
];
const parse = (input) => parseSearch(input, { countryLabels, suggestions });
const labels = (input) => parse(input).map((c) => c.label);

describe("parseSearch", () => {
  it("splits free text into one chip per word", () => {
    expect(labels("NTNU elektronikk")).toEqual(["NTNU", "elektronikk"]);
  });

  it("keeps the other words when a country is included", () => {
    expect(parse("Italy elektronikk")).toEqual([
      { label: "Italia", field: "country" },
      { label: "elektronikk", field: "text" },
    ]);
  });

  it("recognises multi-word and short country names", () => {
    expect(labels("south korea data")).toEqual(["Sør-Korea", "data"]);
    expect(labels("USA")).toEqual(["USA"]);
  });

  it("keeps a full suggestion whole", () => {
    expect(labels("university of queensland")).toEqual(["University of Queensland"]);
    expect(labels("Elektronisk systemdesign og innovasjon")).toHaveLength(1);
  });

  it("drops filler words and empty input", () => {
    expect(labels("elektronikk i Italia")).toEqual(["elektronikk", "Italia"]);
    expect(labels("   ")).toEqual([]);
  });
});
