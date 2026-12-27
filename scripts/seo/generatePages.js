// Runs after the build. Writes one HTML file per sitemap URL with its own title,
// description and link preview, since Facebook, Messenger, Slack and the like
// do not run JavaScript. Firebase serves dist/faq.html on /faq ("cleanUrls").
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = "https://utvekslingsportalen.no";
const root = new URL("../../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const json = (path) => JSON.parse(read(path));

const seo = json("src/languages/no/seo.json");
const countryNames = json("src/languages/no/countries.json");
const { universities } = json("src/data/universities.json");
const homeUniversities = json("src/data/homeUniversities.json");

const slugify = (text) => text.toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "o").replace(/å/g, "a")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const fill = (text, name) => text.replace("{name}", () => name);

const STATIC_ROUTES = {
  "/utvekslinger": "Exchanges", "/fag": "Courses", "/erfaringer": "Experiences", "/statistikk": "Statistics",
  "/for-du-drar": "BeforeYouGo", "/faq": "FAQ", "/kontakt": "Contact", "/land": "Countries", "/skole": "Schools",
};
const countries = Object.fromEntries(Object.keys(universities).map((key) => [slugify(countryNames[key] || key), countryNames[key] || key]));
const schools = Object.fromEntries(Object.keys(homeUniversities).map((key) => [slugify(key), key]));

function metaFor(path) {
  if (STATIC_ROUTES[path]) {
    const route = STATIC_ROUTES[path];
    return { title: `${seo.pageTitles[route]} – Utvekslingsportalen`, description: seo.pageDescriptions[route] };
  }
  const [, type, ...rest] = path.split("/").map(decodeURIComponent);
  const template = { land: seo.country, skole: seo.school, universitet: seo.university }[type];
  const name = type === "land" ? countries[rest[0]] : type === "skole" ? schools[rest[0]] : rest[1];
  return template && name ? { title: fill(template.title, name), description: fill(template.description, name) } : null;
}

const escape = (text) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function render(html, { title, description }, url) {
  const set = (pattern, value) => { html = html.replace(pattern, (_, start, end) => start + escape(value) + end); };
  set(/(<title>)[^<]*(<\/title>)/, title);
  set(/(<meta\s+name="description"\s+content=")[^"]*(")/, description);
  set(/(<meta\s+property="og:title"\s+content=")[^"]*(")/, title);
  set(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, description);
  set(/(<meta\s+property="og:url"\s+content=")[^"]*(")/, url);
  return html.replace("</head>", () => `<link rel="canonical" href="${escape(url)}" />\n</head>`);
}

const dist = fileURLToPath(new URL("dist/", root));
const template = read("dist/index.html");
const urls = [...read("public/sitemap.xml").matchAll(/<loc>([^<]*)<\/loc>/g)]
  .map((match) => match[1].replace(/&amp;/g, "&").replace(/&apos;/g, "'"));

// A "/" inside a name is %2F in the address. Depending on whether the server
// decodes it, the file is looked up as "A%2FB.html" or "A/B.html", so both are written.
let written = 0;
for (const url of urls) {
  const path = url.slice(SITE.length);
  const meta = path !== "/" && metaFor(path);
  if (!meta) continue;
  const parts = path.slice(1).split("/").map(decodeURIComponent);
  const names = new Set([parts.map((part) => part.replace(/\//g, "%2F")).join("/"), parts.join("/")]);
  for (const name of names) {
    const file = join(dist, `${name}.html`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, render(template, meta, url));
  }
  written++;
}
console.log(`pages: ${written} of ${urls.length} URLs`);
