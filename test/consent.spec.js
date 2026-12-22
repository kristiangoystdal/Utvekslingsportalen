import { describe, it, expect, beforeEach, vi } from "vitest";

const script = () => document.head.querySelector('script[src*="googletagmanager"]');

describe("consent", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    document.head.innerHTML = "";
    delete window.gtag;
  });

  it("loads nothing before the visitor has answered", async () => {
    const { loadAnalytics, bannerOpen } = await import("../src/js/consent.js");
    loadAnalytics();
    expect(bannerOpen.value).toBe(true);
    expect(script()).toBeNull();
  });

  it("loads analytics after accept, and remembers it", async () => {
    const { setConsent } = await import("../src/js/consent.js");
    setConsent("yes");
    expect(script()).not.toBeNull();
    expect(localStorage.getItem("analyticsConsent")).toBe("yes");
  });

  it("loads nothing after decline", async () => {
    const { setConsent, bannerOpen } = await import("../src/js/consent.js");
    setConsent("no");
    expect(script()).toBeNull();
    expect(bannerOpen.value).toBe(false);
  });
});
