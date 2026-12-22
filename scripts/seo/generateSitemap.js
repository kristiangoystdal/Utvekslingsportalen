// Writes public/sitemap.xml: the static pages plus one page per university
// that has DBH statistics. Runs before every build (see "prebuild").
import { readFileSync, writeFileSync } from "node:fs";

const SITE = "https://utvekslingsportalen.no";
const STATIC_PATHS = ["/", "/utvekslinger", "/fag", "/erfaringer", "/statistikk", "/for-du-drar", "/faq", "/kontakt", "/land", "/skole"];

const read = (path) => JSON.parse(readFileSync(new URL(`../../src/data/${path}`, import.meta.url), "utf8"));
const { universities } = read("universities.json");
const mapping = read("dbh/universityMapping.json").universities;

const universityPaths = new Set();
for (const match of Object.values(mapping)) {
  if (match && universities[match.country]?.[match.university]) {
    universityPaths.add(`/universitet/${encodeURIComponent(match.country)}/${encodeURIComponent(match.university)}`);
  }
}

// Country and institution pages (slugs as in src/js/destinations.js).
const slugify = (text) => text.toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "o").replace(/å/g, "a")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const countryNames = JSON.parse(readFileSync(new URL("../../src/languages/no/countries.json", import.meta.url), "utf8"));
// Countries without DBH numbers have next to no content, so they are left out.
const countryCodes = { ...read("countriesInformation.json").countryCodes.en, "Costa Rica": "CR", Palestine: "PS" };
const dbhCountries = read("dbh/exchangeStats.json").scopes.all.countries;
const hasDbh = (key) => !!dbhCountries[countryCodes[key]]?.[0]; // 0 = none, null = too few to show
const destinationPaths = [
  ...Object.keys(universities).filter((key) => key !== "Norway" && hasDbh(key)).map((key) => `/land/${slugify(countryNames[key] || key)}`),
  ...Object.keys(read("homeUniversities.json")).map((key) => `/skole/${slugify(key)}`),
];

const escapeXml = (text) => text.replace(/&/g, "&amp;").replace(/'/g, "&apos;");
const urls = [...STATIC_PATHS, ...destinationPaths.sort(), ...[...universityPaths].sort()]
  .map((path) => `  <url><loc>${escapeXml(SITE + path)}</loc></url>`)
  .join("\n");

writeFileSync(
  new URL("../../public/sitemap.xml", import.meta.url),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
);
console.log(`sitemap.xml: ${STATIC_PATHS.length + destinationPaths.length + universityPaths.size} URLs`);
