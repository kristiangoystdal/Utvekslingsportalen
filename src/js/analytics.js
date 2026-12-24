import { consent } from "./consent.js";

// Events are only sent with consent. The wrapper also means a blocked or missing
// script never breaks the app.
export function track(name, params = {}) {
  if (consent.value === "yes" && typeof window.gtag === "function") {
    window.gtag("event", name, params);
  }
}

// Error messages can quote user input, so e-mail addresses are removed.
export function cleanMessage(error) {
  return String(error?.message || error || "unknown")
    .replace(/\S+@\S+/g, "[email]")
    .slice(0, 100);
}

// Reports uncaught errors, to show where the site breaks for real visitors.
export function trackErrors(app) {
  const report = (error) => track("js_error", { description: cleanMessage(error) });
  app.config.errorHandler = (error) => {
    console.error(error);
    report(error);
  };
  window.addEventListener("error", (event) => report(event.error || event.message));
  window.addEventListener("unhandledrejection", (event) => report(event.reason));
}
