// Analytics cookies require consent. Without it Google Analytics only counts page
// views, without cookies. Accepting adds cookies and events (see analytics.js).
import { ref } from "vue";

const GA_ID = "G-31CD94Y5G7";
const KEY = "analyticsConsent";

function read() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

// Keeps our own devices out of the statistics: open any page with ?ikkespor to
// switch Google Analytics off in this browser, and ?spor to switch it back on.
const OPT_OUT_KEY = "analyticsOptOut";

function readOptOut() {
  const params = new URLSearchParams(window.location.search);
  try {
    if (params.has("ikkespor")) localStorage.setItem(OPT_OUT_KEY, "1");
    if (params.has("spor")) localStorage.removeItem(OPT_OUT_KEY);
    return localStorage.getItem(OPT_OUT_KEY) === "1";
  } catch {
    return params.has("ikkespor");
  }
}

export let optedOut = readOptOut();
export const consent = ref(read()); // "yes", "no" or null (not asked)
export const bannerOpen = ref(!optedOut && consent.value === null);

export function loadAnalytics() {
  if (optedOut || window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
  const cookieless = {
    client_storage: "none",
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  };
  window.gtag("config", GA_ID, consent.value === "yes" ? {} : cookieless);
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);
}

function deleteAnalyticsCookies() {
  const domain = window.location.hostname.replace(/^www\./, "");
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0].trim();
    if (!name.startsWith("_ga")) continue;
    for (const d of ["", `; domain=.${domain}`]) {
      document.cookie = `${name}=; Max-Age=0; path=/${d}`;
    }
  }
}

// Called when the admin signs in: from then on this browser is not counted.
export function optOutDevice() {
  optedOut = true;
  bannerOpen.value = false;
  // Stops a Google Analytics script that has already loaded.
  window[`ga-disable-${GA_ID}`] = true;
  try {
    localStorage.setItem(OPT_OUT_KEY, "1");
  } catch {
    // Without storage it only lasts until the page is closed.
  }
  deleteAnalyticsCookies();
}

export function setConsent(value) {
  const withdrawn = consent.value === "yes" && value !== "yes";
  consent.value = value;
  bannerOpen.value = false;
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // Without storage the question is simply asked again next visit.
  }
  if (withdrawn) {
    // Reload, so Google Analytics starts again without cookies and events.
    deleteAnalyticsCookies();
    window.location.reload();
  } else {
    loadAnalytics();
  }
}
