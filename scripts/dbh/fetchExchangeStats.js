#!/usr/bin/env node
// Fetch exchange statistics from DBH (HK-dir), table 142, and write them to
// src/data/dbh/exchangeStats.json.
//
//   node scripts/dbh/fetchExchangeStats.js [--out path] [--force]
//
// On any API error, empty answer or failed sanity check the script exits
// with code 1 and leaves the existing file untouched. --force skips the
// "total dropped by more than 50 %" check (the other checks still run).

import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SOURCE,
  buildQueryPlan,
  assembleStats,
  validateStats,
  validateRows,
} from "./exchangeStats.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DEFAULT_OUT = path.join(ROOT, "src/data/dbh/exchangeStats.json");
const TIMEOUT_MS = 120_000;
const ATTEMPTS = 3;

function parseArgs(argv) {
  const args = { out: DEFAULT_OUT, force: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--out") args.out = path.resolve(argv[++i]);
    else if (argv[i] === "--force") args.force = true;
    else throw new Error(`Ukjent argument: ${argv[i]}`);
  }
  return args;
}

async function postQuery(body) {
  let lastError;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const res = await fetch(SOURCE.api, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const text = await res.text();
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
      }
      return JSON.parse(text);
    } catch (error) {
      lastError = error;
      if (attempt < ATTEMPTS) {
        await new Promise((r) => setTimeout(r, 2000 * attempt));
      }
    }
  }
  throw lastError;
}

async function readPrevious(file) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const plan = buildQueryPlan();
  const results = [];

  for (const query of plan) {
    let rows;
    try {
      rows = await postQuery(query.body);
    } catch (error) {
      throw new Error(`DBH-spørringen ${query.id} feilet: ${error.message}`);
    }
    validateRows(rows, query);
    console.log(`${query.id.padEnd(36)} ${rows.length} rader`);
    results.push({ query, rows });
  }

  const stats = assembleStats(results, { fetchedAt: new Date().toISOString().slice(0, 10) });
  const previous = await readPrevious(args.out);
  validateStats(stats, previous, { maxDrop: args.force ? 1 : 0.5 });

  // Write to a temp file first so a crash never leaves a half-written file.
  await mkdir(path.dirname(args.out), { recursive: true });
  const tmp = `${args.out}.tmp`;
  await writeFile(tmp, `${JSON.stringify(stats)}\n`);
  await rename(tmp, args.out);

  const all = stats.scopes.all;
  console.log(
    `\nSkrev ${path.relative(ROOT, args.out)}: ${all.total[0]} opphold, ` +
      `${Object.keys(all.universities).length} universiteter, ` +
      `${Object.keys(all.countries).length} land, ` +
      `${Object.keys(stats.institutions).length} norske institusjoner`,
  );
}

main().catch((error) => {
  console.error(`\nFEIL: ${error.message}`);
  console.error("Forrige datafil er beholdt uendret.");
  process.exit(1);
});
