import i18n from "./i18n";

// Pages that are of no use as a search result.
const NOINDEX_ROUTES = ["Login", "Account", "Admin", "NotFound"];

export function setNoIndex(noindex) {
  let robots = document.querySelector("meta[name='robots']");
  if (!noindex) {
    robots?.remove();
    return;
  }
  if (!robots) {
    robots = document.createElement("meta");
    robots.setAttribute("name", "robots");
    document.head.appendChild(robots);
  }
  robots.setAttribute("content", "noindex");
}

// Each address is its own canonical page. Pre-rendered pages already have the
// tag, so it has to follow along when the visitor navigates.
export function setCanonical(path) {
  let link = document.querySelector("link[rel='canonical']");
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", `https://utvekslingsportalen.no${path === "/" ? "" : path}`);
}

// Sets document.title and the meta description tag from the seo.json
// translation files, keyed by route name. Called on every navigation
// (router.afterEach) and whenever the locale changes without navigating
// (the language switcher in Header.vue), so both stay in sync with $i18n.locale.
export function updatePageMeta(routeName) {
  if (!routeName) return;

  setNoIndex(NOINDEX_ROUTES.includes(routeName));

  const title = i18n.global.t(`seo.pageTitles.${routeName}`);
  if (title && title !== `seo.pageTitles.${routeName}`) {
    document.title = title;
  }

  const description = i18n.global.t(`seo.pageDescriptions.${routeName}`);
  if (description && description !== `seo.pageDescriptions.${routeName}`) {
    let desc = document.querySelector("meta[name='description']");
    if (!desc) {
      desc = document.createElement("meta");
      desc.setAttribute("name", "description");
      document.head.appendChild(desc);
    }
    desc.setAttribute("content", description);
  }
}
