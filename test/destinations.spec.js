import { describe, it, expect } from "vitest";
import { slugify, COUNTRIES, SCHOOLS, countryBySlug, schoolBySlug, courseSwaps, groupByHomeCourse } from "../src/js/destinations.js";

describe("destination slugs", () => {
  it("handles Norwegian letters", () => {
    expect(slugify("Østerrike")).toBe("osterrike");
    expect(slugify("HiØ")).toBe("hio");
    expect(countryBySlug("sor-korea").key).toBe("South Korea");
    expect(schoolBySlug("ntnu").key).toBe("NTNU");
  });

  it("are unique", () => {
    for (const items of [COUNTRIES, SCHOOLS]) {
      expect(new Set(items.map((i) => i.slug)).size).toBe(items.length);
    }
  });
});

describe("course swaps", () => {
  const exchanges = {
    a: { country: "Italy", university: "UniPd", sameUniversity: true, homeUniversity: "N" },
    b: { country: "Italy", university: "UniPd", sameUniversity: false, secondCountry: "Spain", secondUniversity: "UPM", homeUniversity: "N" },
  };
  const course = (code, name) => ({ replacedCourseCode: code, courseName: name });
  const courses = {
    a: { Høst: [course("ttt1", "Signals")] },
    b: { Høst: [course("TTT1", "Signals")], Vår: [course("X2", "Radio")] },
  };

  it("puts the spring of a split exchange in the second country", () => {
    const spain = courseSwaps(exchanges, courses).filter((s) => s.country === "Spain");
    expect(spain.map((s) => s.course.courseName)).toEqual(["Radio"]);
  });

  it("groups by home course and counts exchanges", () => {
    const [first] = groupByHomeCourse(courseSwaps(exchanges, courses));
    expect(first).toMatchObject({ code: "TTT1", count: 2 });
    expect(first.taken).toEqual([{ name: "Signals", university: "UniPd", country: "Italy" }]);
  });
});
