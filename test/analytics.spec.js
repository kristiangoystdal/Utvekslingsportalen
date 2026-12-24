import { describe, it, expect, vi, afterEach } from "vitest";
import { track, cleanMessage } from "../src/js/analytics.js";
import { consent } from "../src/js/consent.js";
import { courseSearchText, parseSearch } from "../src/js/searchQuery.js";

afterEach(() => {
  delete window.gtag;
  consent.value = null;
});

describe("analytics", () => {
  it("does nothing without gtag, and forwards events with it", () => {
    expect(() => track("x")).not.toThrow();
    window.gtag = vi.fn();
    track("exchange_search", { results: 0 });
    expect(window.gtag).not.toHaveBeenCalled();
    consent.value = "yes";
    track("exchange_search", { results: 0 });
    expect(window.gtag).toHaveBeenCalledWith("event", "exchange_search", { results: 0 });
  });

  it("removes e-mail addresses from error messages", () => {
    expect(cleanMessage(new Error("bad user ola@example.com"))).toBe("bad user [email]");
  });
});

describe("course search", () => {
  it("includes course names and codes", () => {
    const text = courseSearchText({ courses: { Høst: [{ courseName: "Marketing", courseCode: "TTT4120" }] } });
    expect(text).toContain("ttt4120");
    expect(text).toContain("marketing");
  });

  it("ignores 'of' between words", () => {
    const words = parseSearch("Kybernetikk of robotikk", { countryLabels: new Map() });
    expect(words.map((c) => c.label)).toEqual(["Kybernetikk", "robotikk"]);
  });
});
