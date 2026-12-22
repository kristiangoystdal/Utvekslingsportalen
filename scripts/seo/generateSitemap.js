// Writes public/sitemap.xml: the static pages plus one page per university
// that has DBH statistics. Runs before every build (see "prebuild").
import { readFileSync, writeFileSync } from "node:fs";

const SITE = "https://utvekslingsportalen.no";
const STATIC_PATHS = ["/", "/utvekslinger", "/fag", "/erfaringer", "/statistikk", "/for-du-drar", "/faq", "/kontakt"];

const read = (path) => JSON.parse(readFileSync(new URL(`../../src/data/${path}`, import.meta.url), "utf8"));
const { universities } = read("universities.json");
const mapping = read("dbh/universityMapping.json").universities;

const universityPaths = new Set();
for (const match of Object.values(mapping)) {
  if (match && universities[match.country]?.[match.university]) {
    universityPaths.add(`/universitet/${encodeURIComponent(match.country)}/${encodeURIComponent(match.university)}`);
  }
}

const escapeXml = (text) => text.replace(/&/g, "&amp;").replace(/'/g, "&apos;");
const urls = [...STATIC_PATHS, ...[...universityPaths].sort()]
  .map((path) => `  <url><loc>${escapeXml(SITE + path)}</loc></url>`)
  .join("\n");

writeFileSync(
  new URL("../../public/sitemap.xml", import.meta.url),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
);
console.log(`sitemap.xml: ${STATIC_PATHS.length + universityPaths.size} URLs`);
