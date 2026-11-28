import { describe, it, expect } from "vitest";
import { safeRedirect } from "../src/js/safeRedirect.js";

describe("safeRedirect", () => {
  it("keeps paths on this site, including the query", () => {
    expect(safeRedirect("/profil?tab=exchange")).toBe("/profil?tab=exchange");
    expect(safeRedirect("/erfaringer/abc")).toBe("/erfaringer/abc");
  });

  it("falls back for other sites, odd values and the login page itself", () => {
    for (const bad of ["//evil.example", "/\\evil.example", "https://evil.example", "javascript:alert(1)", "", null, undefined, ["/profil"], "/logg_inn?redirect=/x"]) {
      expect(safeRedirect(bad), String(bad)).toBe("/profil");
    }
    expect(safeRedirect("https://evil.example", "/")).toBe("/");
  });
});
