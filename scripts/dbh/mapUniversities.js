#!/usr/bin/env node
// Check the DBH -> portal university mapping and write a report of DBH names
// without a match.
//
//   node scripts/dbh/mapUniversities.js          check + report
//   node scripts/dbh/mapUniversities.js --seed   also add identical names
//
// Report: scripts/dbh/output/unmatched-report.md (gitignored, internal).
// Exits with code 1 if the mapping points at a portal university that does
// not exist.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildCountryIndex,
  seedMapping,
  checkMapping,
  unmatchedKeys,
  suggestMatches,
  splitKey,
} from "./universityMapping.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const FILES = {
  stats: path.join(ROOT, "src/data/dbh/exchangeStats.json"),
  mapping: path.join(ROOT, "src/data/dbh/universityMapping.json"),
  universities: path.join(ROOT, "src/data/universities.json"),
  countries: path.join(ROOT, "src/data/countriesInformation.json"),
  report: path.join(ROOT, "scripts/dbh/output/unmatched-report.md"),
};

const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));

async function readMapping() {
  try {
    return (await readJson(FILES.mapping)).universities || {};
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}

async function writeMapping(universities) {
  const file = {
    _info:
      'DBH-navn ("LANDKODE|navn") -> universitet i portalen. null = sjekket, skal ikke kobles. ' +
      "Rediger for hånd; kjør `npm run dbh:map` for rapport over navn uten treff.",
    universities,
  };
  await writeFile(FILES.mapping, `${JSON.stringify(file, null, 2)}\n`);
}

const fmt = (n) => (n === null ? "<3" : String(n));

async function main() {
  const seed = process.argv.includes("--seed");
  const [stats, portal, countries] = await Promise.all([
    readJson(FILES.stats),
    readJson(FILES.universities).then((d) => d.universities),
    readJson(FILES.countries).then((d) => d.countryCodes.en),
  ]);
  const countryByCode = buildCountryIndex(portal, countries);

  // Period totals for all Norwegian institutions; union of every scope's keys
  // so no name is missed.
  const totals = stats.scopes.all.universities;
  const dbhKeys = [
    ...new Set(Object.values(stats.scopes).flatMap((s) => Object.keys(s.universities))),
  ].sort((a, b) => a.localeCompare(b, "nb"));

  let mapping = await readMapping();
  let seeded = { added: [], ambiguous: [] };
  if (seed) {
    seeded = seedMapping(mapping, dbhKeys, portal, countryByCode);
    mapping = seeded.mapping;
    await writeMapping(mapping);
  }

  const { errors, stale, shared } = checkMapping(mapping, dbhKeys, portal);
  const unmatched = unmatchedKeys(mapping, dbhKeys).sort(
    (a, b) => (totals[b]?.[0] ?? 0) - (totals[a]?.[0] ?? 0) || a.localeCompare(b, "nb"),
  );
  const mapped = dbhKeys.filter((k) => mapping[k]);
  const excluded = dbhKeys.filter((k) => mapping[k] === null);

  const visibleSum = (keys) => keys.reduce((s, k) => s + (totals[k]?.[0] ?? 0), 0);
  const allSum = visibleSum(dbhKeys);
  const pct = (n) => `${((100 * n) / allSum).toFixed(1)} %`;

  const countryName = (code) => stats.countryNames[code] || code;
  const missingCountries = [
    ...new Set(unmatched.map((k) => splitKey(k).countryCode).filter((c) => !countryByCode[c])),
  ].sort();

  const lines = [
    "# DBH-universiteter uten treff i portalen",
    "",
    `Data hentet ${stats.fetchedAt}. Rapport laget ${new Date().toISOString().slice(0, 10)}.`,
    "Tall er utvekslingsopphold 2021–2025 for alle norske institusjoner (telt per semester). «<3» = skjult av DBH.",
    "",
    "## Oppsummering",
    "",
    `- DBH-navn totalt: ${dbhKeys.length}`,
    `- Koblet: ${mapped.length} (${pct(visibleSum(mapped))} av synlige opphold)`,
    `- Sjekket, ikke koblet (null): ${excluded.length}`,
    `- Uten treff: ${unmatched.length} (${pct(visibleSum(unmatched))} av synlige opphold)`,
    seed ? `- Lagt til nå (like navn): ${seeded.added.length}` : null,
    "",
  ].filter((l) => l !== null);

  if (errors.length) {
    lines.push("## FEIL: kobling til universitet som ikke finnes", "");
    for (const e of errors) lines.push(`- \`${e.key}\` -> ${JSON.stringify(e.target)}`);
    lines.push("");
  }
  if (seeded.ambiguous.length) {
    lines.push("## Like navn med flere treff (ikke lagt inn)", "");
    for (const a of seeded.ambiguous) {
      lines.push(`- \`${a.key}\`: ${a.hits.map((h) => h.university).join(" / ")}`);
    }
    lines.push("");
  }
  if (shared.length) {
    lines.push(
      "## Flere DBH-navn på samme universitet",
      "",
      "Tallene kan ikke legges sammen uten å miste skjulte verdier. Visningen må håndtere dette.",
      "",
    );
    for (const s of shared) lines.push(`- ${s.target}: ${s.keys.map((k) => `\`${k}\``).join(", ")}`);
    lines.push("");
  }
  if (missingCountries.length) {
    lines.push("## Land i DBH som ikke finnes i portalen", "");
    for (const c of missingCountries) {
      const n = unmatched.filter((k) => splitKey(k).countryCode === c).length;
      lines.push(`- ${c} ${countryName(c)} (${n} navn)`);
    }
    lines.push("");
  }

  lines.push(
    "## Navn uten treff",
    "",
    "Forslag er rangert etter navnelikhet og brukes ikke før de er lagt inn i universityMapping.json.",
    "",
    "| Opphold | Land | DBH-navn | Forslag i portalen |",
    "| ---: | --- | --- | --- |",
  );
  for (const key of unmatched) {
    const { countryCode, name } = splitKey(key);
    const suggestions = suggestMatches(key, portal, countryByCode)
      .map((s) => `${s.university} (${Math.round(s.score * 100)} %)`)
      .join("<br>");
    const country = countryByCode[countryCode] ? countryName(countryCode) : `${countryName(countryCode)} ⚠️`;
    lines.push(`| ${fmt(totals[key]?.[0] ?? null)} | ${country} | ${name.replace(/\|/g, "\\|")} | ${suggestions} |`);
  }
  lines.push("");

  if (stale.length) {
    lines.push("## Koblinger som ikke lenger finnes i DBH-dataene", "");
    for (const k of stale) lines.push(`- \`${k}\``);
    lines.push("");
  }

  await mkdir(path.dirname(FILES.report), { recursive: true });
  await writeFile(FILES.report, lines.join("\n"));

  console.log(
    `${mapped.length} koblet, ${excluded.length} null, ${unmatched.length} uten treff` +
      (seed ? `, ${seeded.added.length} lagt til` : "") +
      `\nRapport: ${path.relative(ROOT, FILES.report)}`,
  );
  if (errors.length) {
    console.error(`FEIL: ${errors.length} koblinger peker på universiteter som ikke finnes.`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(`FEIL: ${error.message}`);
  process.exit(1);
});
