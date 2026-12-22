// Fixes known inconsistencies in stored exchange records before the app uses them.

// Spellings found in the database that differ from src/data/universities.json.
const UNIVERSITY_ALIASES = {
  "Universidad Politécnica de Valencia": "Universitat Politècnica de València",
  "Indian Institute of Technology Madras": "Indian Institute of Technology, Madras",
};

const isMissing = (value) => !value || value === "null" || value === "undefined";

export function normalizeExchange(exchange) {
  if (!exchange || typeof exchange !== "object") return exchange;
  const result = { ...exchange };
  for (const key of ["university", "secondUniversity"]) {
    if (UNIVERSITY_ALIASES[result[key]]) result[key] = UNIVERSITY_ALIASES[result[key]];
  }
  // A split exchange without a second university is shown as a single one.
  if (result.sameUniversity === false && isMissing(result.secondUniversity)) {
    result.sameUniversity = true;
  }
  return result;
}

export function normalizeExchanges(exchanges) {
  return Object.fromEntries(
    Object.entries(exchanges || {}).map(([id, exchange]) => [id, normalizeExchange(exchange)])
  );
}
