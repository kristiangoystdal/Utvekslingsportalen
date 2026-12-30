import { describe, it, expect } from "vitest";
import { buildSuggestions, filterSuggestions, shortStudy } from "../src/js/homeSuggestions.js";

const types = { country: "Land", university: "Universitet", study: "Studie" };
const all = buildSuggestions({
  countries: ["Italia"],
  universities: ["Politecnico di Milano (PoliMi)", "Politecnico di Milano"],
  studies: ["Datateknologi (Master 5 år)"],
}, types);

describe("home suggestions", () => {
  it("removes duplicates and university abbreviations", () => {
    expect(all.map((s) => s.label)).toEqual(["Italia", "Politecnico di Milano", "Datateknologi (Master 5 år)"]);
  });
  it("ranks prefix matches first and ignores empty input", () => {
    expect(filterSuggestions(all, "  ")).toEqual([]);
    expect(filterSuggestions(all, "ita")[0].label).toBe("Italia");
    expect(filterSuggestions(all, "milano")[0].field).toBe("university");
  });
  it("shortens study names", () => {
    expect(shortStudy("Datateknologi (Master 5 år)")).toBe("Datateknologi");
  });
});
