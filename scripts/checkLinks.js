#!/usr/bin/env node
// Check the external links in src/data/officialLinks.json and
// src/data/homeUniversityLinks.json.
//
//   node scripts/checkLinks.js [--report report.md]
//
// Exits with code 1 if a link is dead (404/410) or broken (server error or
// no answer). Sites that refuse automated requests (401/403/429) are listed
// as "could not check", not as dead, to avoid false alarms.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILES = ["src/data/officialLinks.json", "src/data/homeUniversityLinks.json"];
const TIMEOUT_MS = 30_000;

/** All links as { source, key, url }. */
export function collectLinks(files) {
  return files.flatMap(({ name, data }) =>
    Object.entries(data.links).map(([key, link]) => ({ source: name, key, url: link.url })),
  );
}

/** "ok" | "dead" | "broken" | "blocked" from an HTTP status or an error. */
export function classify(status, error) {
  if (error || status == null) return "broken";
  if (status >= 200 && status < 400) return "ok";
  if (status === 404 || status === 410) return "dead";
  if (status === 401 || status === 403 || status === 429) return "blocked";
  return "broken";
}

async function check(url) {
  let last = { status: null, error: null };
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, {
        redirect: "follow",
        headers: { "User-Agent": "Utvekslingsportalen link check (+https://utvekslingsportalen.no)" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      await res.body?.cancel();
      last = { status: res.status, error: null };
      if (classify(res.status) === "ok") break;
    } catch (error) {
      last = { status: null, error: error.message };
    }
  }
  return { ...last, result: classify(last.status, last.error) };
}

export function report(results, date) {
  const bad = results.filter((r) => r.result === "dead" || r.result === "broken");
  const blocked = results.filter((r) => r.result === "blocked");
  const line = (r) => `- \`${r.key}\` (${r.source}): ${r.url} → ${r.status ?? r.error}`;
  return [
    `Lenkesjekk ${date}: ${results.length} lenker, ${bad.length} døde eller ødelagte, ${blocked.length} kunne ikke sjekkes.`,
    "",
    ...(bad.length ? ["## Må fikses", "", ...bad.map(line), ""] : []),
    ...(blocked.length ? ["## Kunne ikke sjekkes automatisk (sjekk for hånd)", "", ...blocked.map(line), ""] : []),
    "Rett lenken i datafilen og oppdater `checkedAt`.",
  ].join("\n");
}

async function main() {
  const i = process.argv.indexOf("--report");
  const reportPath = i > 0 ? process.argv[i + 1] : null;
  const files = await Promise.all(
    FILES.map(async (name) => ({ name, data: JSON.parse(await readFile(path.join(ROOT, name), "utf8")) })),
  );
  const links = collectLinks(files);
  const results = [];
  for (const link of links) {
    const res = await check(link.url);
    console.log(`${res.result.padEnd(7)} ${String(res.status ?? "-").padEnd(4)} ${link.key}`);
    results.push({ ...link, ...res });
  }
  const text = report(results, new Date().toISOString().slice(0, 10));
  console.log(`\n${text}`);
  if (reportPath) await writeFile(reportPath, text);
  if (results.some((r) => r.result === "dead" || r.result === "broken")) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`FEIL: ${error.message}`);
    process.exit(1);
  });
}
