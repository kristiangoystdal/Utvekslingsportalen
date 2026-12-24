import { describe, it, expect, beforeEach, vi } from "vitest";

const script = () => document.head.querySelector('script[src*="googletagmanager"]');

describe("consent", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    document.head.innerHTML = "";
    delete window.gtag;
  });

  const config = () => Array.from(window.dataLayer.find((a) => a[0] === "config"))[2];

  beforeEach(() => {
    delete window.dataLayer;
  });

  it("counts without cookies before the visitor has answered", async () => {
    const { loadAnalytics, bannerOpen } = await import("../src/js/consent.js");
    loadAnalytics();
    expect(bannerOpen.value).toBe(true);
    expect(script()).not.toBeNull();
    expect(config().client_storage).toBe("none");
  });

  it("uses cookies after accept, and remembers it", async () => {
    const { setConsent } = await import("../src/js/consent.js");
    setConsent("yes");
    expect(config()).toEqual({});
    expect(localStorage.getItem("analyticsConsent")).toBe("yes");
  });

  it("stays without cookies after decline", async () => {
    const { setConsent, bannerOpen } = await import("../src/js/consent.js");
    setConsent("no");
    expect(config().client_storage).toBe("none");
    expect(bannerOpen.value).toBe(false);
  });
});
