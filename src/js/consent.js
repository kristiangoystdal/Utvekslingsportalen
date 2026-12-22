// Analytics cookies require consent, so Google Analytics is only loaded after
// the visitor has accepted.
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

export const consent = ref(read()); // "yes", "no" or null (not asked)
export const bannerOpen = ref(consent.value === null);

export function loadAnalytics() {
  if (consent.value !== "yes" || window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID);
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

export function setConsent(value) {
  consent.value = value;
  bannerOpen.value = false;
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // Without storage the question is simply asked again next visit.
  }
  if (value === "yes") {
    loadAnalytics();
  } else if (window.gtag) {
    // Withdrawn: stop the loaded script by reloading without it.
    window[`ga-disable-${GA_ID}`] = true;
    deleteAnalyticsCookies();
    window.location.reload();
  }
}
