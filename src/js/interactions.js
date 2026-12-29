// Logs what visitors press and where they leave, to find where they get stuck.
// Goes through track(), so nothing is sent without consent or from opted-out devices.
import { track } from "./analytics.js";

const TARGETS = "[data-track], a[href], button, [role='button'], [role='tab'], [role='option'], .v-list-item";

// Only labels of controls are read, never what is typed into fields.
export function describeClick(element, route = window.location.pathname) {
  const el = element?.closest?.(TARGETS);
  if (!el) return null;
  const link = el.getAttribute("href");
  const kind = el.getAttribute("role") || (link ? "link" : el.tagName === "BUTTON" ? "button" : "item");
  let label = el.dataset.track;
  if (!label && link) {
    // Without query and hash, which can hold search text. Mail and phone links only give the scheme.
    label = /^(mailto|tel):/i.test(link) ? link.split(":")[0] : link.split(/[?#]/)[0];
  }
  // List rows on the profile and admin pages can hold personal details.
  if (!label && !(kind === "item" && /^\/(profil|admin)/.test(route))) {
    label = el.getAttribute("aria-label") || el.textContent;
  }
  label = String(label || "").replace(/\s+/g, " ").trim().replace(/\S+@\S+/g, "[email]").slice(0, 80);
  return { click_label: label || "(uten tekst)", click_kind: kind };
}

export function trackInteractions(router) {
  let route = window.location.pathname;
  let since = Date.now();
  let visible = 0;
  let maxScroll = 0;
  let lastClick = "";

  const seconds = () => Math.round((visible + (since ? Date.now() - since : 0)) / 1000);
  const measureScroll = () => {
    const height = document.documentElement.scrollHeight;
    if (height) maxScroll = Math.max(maxScroll, Math.min(100, Math.round(((window.scrollY + window.innerHeight) / height) * 100)));
  };
  const summary = (event) => track(event, { route, seconds: seconds(), max_scroll: maxScroll, last_click: lastClick });

  document.addEventListener("click", (event) => {
    const click = describeClick(event.target, route);
    if (!click) return;
    lastClick = click.click_label;
    track("ui_click", { route, ...click });
  }, true);

  window.addEventListener("scroll", measureScroll, { passive: true });

  // "page_hidden" fires when the tab is closed, but also when the visitor switches
  // tab or app: browsers cannot tell these apart reliably.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      measureScroll();
      summary("page_hidden");
      visible += Date.now() - since;
      since = 0;
    } else {
      since = Date.now();
    }
  });

  router.afterEach((to, from) => {
    if (to.path === from.path) return;
    if (from.matched.length) summary("page_exit");
    route = to.path;
    since = Date.now();
    visible = 0;
    maxScroll = 0;
  });
}
