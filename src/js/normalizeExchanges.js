// Fixes known inconsistencies in stored exchange records before the app uses them.

// Spellings found in the database that differ from src/data/universities.json.
const UNIVERSITY_ALIASES = {
  "Universidad Politécnica de Valencia": "Universitat Politècnica de València",
  "Indian Institute of Technology Madras": "Indian Institute of Technology, Madras",
};

const isMissing = (value) => !value || value === "null" || value === "undefined";

// "psykologi bachelor", "Lektor 8–13" -> "Psykologi (Bachelor)", "Lektor 8-13"
export function normalizeStudy(study) {
  if (typeof study !== "string") return study;
  const tidy = study
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[–—]/g, "-")
    .replace(/ (bachelor|master)$/i, (_, degree) => ` (${degree[0].toUpperCase()}${degree.slice(1).toLowerCase()})`);
  return tidy.charAt(0).toUpperCase() + tidy.slice(1);
}

export function normalizeExchange(exchange) {
  if (!exchange || typeof exchange !== "object") return exchange;
  const result = { ...exchange };
  for (const key of ["university", "secondUniversity"]) {
    if (UNIVERSITY_ALIASES[result[key]]) result[key] = UNIVERSITY_ALIASES[result[key]];
  }
  if (result.study) result.study = normalizeStudy(result.study);
  // A split exchange without a second university is shown as a single one.
  if (result.sameUniversity === false && isMissing(result.secondUniversity)) {
    result.sameUniversity = true;
  }
  return result;
}

export function normalizeExchanges(exchanges) {
  const entries = Object.entries(exchanges || {}).map(([id, exchange]) => [id, normalizeExchange(exchange)]);

  // Names that only differ by letter case get the most common spelling.
  const counts = new Map();
  for (const [, exchange] of entries) {
    if (typeof exchange?.study !== "string") continue;
    const key = exchange.study.toLowerCase();
    const variants = counts.get(key) || new Map();
    variants.set(exchange.study, (variants.get(exchange.study) || 0) + 1);
    counts.set(key, variants);
  }
  for (const [, exchange] of entries) {
    const variants = typeof exchange?.study === "string" && counts.get(exchange.study.toLowerCase());
    if (variants) exchange.study = [...variants].sort((a, b) => b[1] - a[1])[0][0];
  }

  return Object.fromEntries(entries);
}
