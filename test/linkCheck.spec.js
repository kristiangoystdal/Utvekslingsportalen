import { describe, it, expect } from "vitest";
import { classify, collectLinks, report } from "../scripts/checkLinks.js";
import { pickHomeUniversity } from "../src/js/checklist.js";
import homeUniversityLinks from "../src/data/homeUniversityLinks.json";
import homeUniversities from "../src/data/homeUniversities.json";
import officialLinks from "../src/data/officialLinks.json";

describe("home university links", () => {
  it("cover every home university with an https link and check date", () => {
    expect(Object.keys(homeUniversityLinks.links).sort()).toEqual(Object.keys(homeUniversities).sort());
    for (const [key, link] of Object.entries(homeUniversityLinks.links)) {
      expect(link.url, key).toMatch(/^https:\/\//);
      expect(link.checkedAt, key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe("link check", () => {
  it("classifies answers without flagging bot blocks as dead", () => {
    expect(classify(200)).toBe("ok");
    expect(classify(301)).toBe("ok");
    expect(classify(404)).toBe("dead");
    expect(classify(410)).toBe("dead");
    expect(classify(403)).toBe("blocked");
    expect(classify(429)).toBe("blocked");
    expect(classify(500)).toBe("broken");
    expect(classify(null, "timeout")).toBe("broken");
  });

  it("collects links from both data files", () => {
    const links = collectLinks([
      { name: "official", data: officialLinks },
      { name: "home", data: homeUniversityLinks },
    ]);
    expect(links.length).toBe(Object.keys(officialLinks.links).length + Object.keys(homeUniversityLinks.links).length);
    expect(links.find((l) => l.key === "NTNU").source).toBe("home");
  });

  it("writes a report that lists what to fix", () => {
    const text = report([
      { key: "UiO", source: "home", url: "https://x", status: 404, result: "dead" },
      { key: "BI", source: "home", url: "https://y", status: 403, result: "blocked" },
      { key: "NHH", source: "home", url: "https://z", status: 200, result: "ok" },
    ], "2026-11-28");
    expect(text).toMatch(/3 lenker, 1 døde eller ødelagte, 1 kunne ikke sjekkes/);
    expect(text).toMatch(/## Må fikses[\s\S]*UiO/);
    expect(text).not.toMatch(/NHH/);
  });
});

describe("pickHomeUniversity", () => {
  const keys = ["NTNU", "UiO", "INN"];
  it("prefers the saved choice, then the profile", () => {
    expect(pickHomeUniversity(keys, { saved: "UiO", profile: "NTNU" })).toBe("UiO");
    expect(pickHomeUniversity(keys, { profile: "NTNU" })).toBe("NTNU");
    expect(pickHomeUniversity(keys, { profile: "Universitetet i Innlandet (INN)" })).toBe("INN");
    expect(pickHomeUniversity(keys, { saved: "Removed", profile: "Unknown" })).toBe("");
    expect(pickHomeUniversity(keys)).toBe("");
  });
});
