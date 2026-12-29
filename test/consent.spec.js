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

  it("never loads analytics on an opted-out device", async () => {
    window.history.replaceState(null, "", "/?ikkespor");
    let mod = await import("../src/js/consent.js");
    mod.loadAnalytics();
    expect(script()).toBeNull();
    expect(mod.bannerOpen.value).toBe(false);

    // Remembered on the next visit, without the parameter.
    window.history.replaceState(null, "", "/");
    vi.resetModules();
    mod = await import("../src/js/consent.js");
    mod.setConsent("yes");
    expect(script()).toBeNull();

    window.history.replaceState(null, "", "/?spor");
    vi.resetModules();
    mod = await import("../src/js/consent.js");
    mod.loadAnalytics();
    expect(script()).not.toBeNull();
    window.history.replaceState(null, "", "/");
  });

  it("stops counting a device when the admin signs in", async () => {
    const { loadAnalytics, optOutDevice, bannerOpen } = await import("../src/js/consent.js");
    loadAnalytics();
    optOutDevice();
    expect(window["ga-disable-G-31CD94Y5G7"]).toBe(true);
    expect(localStorage.getItem("analyticsOptOut")).toBe("1");
    expect(bannerOpen.value).toBe(false);
    delete window["ga-disable-G-31CD94Y5G7"];
  });
});
