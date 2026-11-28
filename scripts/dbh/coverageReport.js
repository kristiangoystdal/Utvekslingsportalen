#!/usr/bin/env node
// Internal list: popular destinations (by DBH numbers) with few or no
// course swaps in the portal. Not published anywhere.
//
//   node scripts/dbh/coverageReport.js [--max-courses 5] [--limit 50]
//        [--exchanges file.json --courses file.json]
//
// Reads /exchanges and /courses from the public Realtime Database (read
// only), or from local export files. Writes
// scripts/dbh/output/coverage-report.md (gitignored).

import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { invertMapping, combineEntries } from "../../src/js/dbhStats.js";
import { countPortalExchanges } from "../../src/js/portalUniversityStats.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DB_URL = "https://utveksling-database-default-rtdb.europe-west1.firebasedatabase.app";
const OUT = path.join(ROOT, "scripts/dbh/output/coverage-report.md");

function parseArgs(argv) {
  const args = { maxCourses: 5, limit: 50, exchanges: null, courses: null };
  for (let i = 0; i < argv.length; i++) {
    const next = () => argv[++i];
    if (argv[i] === "--max-courses") args.maxCourses = Number(next());
    else if (argv[i] === "--limit") args.limit = Number(next());
    else if (argv[i] === "--exchanges") args.exchanges = next();
    else if (argv[i] === "--courses") args.courses = next();
    else throw new Error(`Ukjent argument: ${argv[i]}`);
  }
  return args;
}

const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));

async function loadNode(name, file) {
  if (file) return readJson(path.resolve(file));
  const res = await fetch(`${DB_URL}/${name}.json`, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`Klarte ikke å hente /${name}: HTTP ${res.status}`);
  return (await res.json()) || {};
}

const fmt = (entry) => (entry.value === null ? "<3" : `${entry.value}${entry.atLeast ? "+" : ""}`);
const cell = (text) => String(text).replace(/\|/g, "\\|");

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const [stats, mappingFile, exchanges, courses] = await Promise.all([
    readJson(path.join(ROOT, "src/data/dbh/exchangeStats.json")),
    readJson(path.join(ROOT, "src/data/dbh/universityMapping.json")),
    loadNode("exchanges", args.exchanges),
    loadNode("courses", args.courses),
  ]);
  const mapping = mappingFile.universities;
  const all = stats.scopes.all.universities;

  // Mapped portal universities: DBH stays vs. what the portal has.
  const mapped = Object.entries(invertMapping(mapping)).map(([id, keys]) => {
    const [country, university] = id.split("|");
    const [total] = combineEntries(keys.map((k) => all[k] ?? null), 1);
    return { country, university, total, ...countPortalExchanges(exchanges, courses, country, university) };
  });
  const gaps = mapped
    .filter((m) => m.total.value && m.courses <= args.maxCourses)
    .sort((a, b) => b.total.value - a.total.value)
    .slice(0, args.limit);

  // Popular DBH names that are not in the portal at all.
  const missing = Object.entries(all)
    .filter(([key, entry]) => !(key in mapping) && entry[0])
    .sort((a, b) => b[1][0] - a[1][0])
    .slice(0, args.limit);

  const lines = [
    "# Populære studiesteder med få fagbytter i portalen",
    "",
    `Internt. DBH-data hentet ${stats.fetchedAt}, portaldata hentet ${new Date().toISOString().slice(0, 10)}.`,
    `DBH-tall er utvekslingsopphold ${stats.years[0]}–${stats.years.at(-1)} for alle norske institusjoner, telt per semester.`,
    "",
    `## I portalen, men med høyst ${args.maxCourses} fagbytter`,
    "",
    "| DBH-opphold | Utvekslinger i portalen | Fagbytter | Land | Universitet |",
    "| ---: | ---: | ---: | --- | --- |",
    ...gaps.map((g) => `| ${fmt(g.total)} | ${g.exchanges} | ${g.courses} | ${g.country} | ${cell(g.university)} |`),
    "",
    "## Ikke koblet til portalen",
    "",
    "Mangler i portalen eller i universityMapping.json. Se også unmatched-report.md.",
    "",
    "| DBH-opphold | Land | DBH-navn |",
    "| ---: | --- | --- |",
    ...missing.map(([key, entry]) => {
      const i = key.indexOf("|");
      return `| ${entry[0]} | ${stats.countryNames[key.slice(0, i)] || key.slice(0, i)} | ${cell(key.slice(i + 1))} |`;
    }),
    "",
  ];

  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, lines.join("\n"));
  console.log(`${gaps.length} med få fagbytter, ${missing.length} ikke koblet\nRapport: ${path.relative(ROOT, OUT)}`);
}

main().catch((error) => {
  console.error(`FEIL: ${error.message}`);
  process.exit(1);
});
