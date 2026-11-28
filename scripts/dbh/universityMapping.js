// Pure helpers for mapping DBH university names to the portal's universities.
//
// The mapping file (src/data/dbh/universityMapping.json) is edited by hand:
//   "CC|DBH name": { "country": "<portal country>", "university": "<portal key>" }
//   "CC|DBH name": null   -> checked by hand, deliberately not mapped
// Names that are not in the file are unmatched and show up in the report.
// Nothing is ever merged automatically: seeding only adds names that are
// identical (ignoring case and spacing) to a portal university in the same
// country, and never overwrites an existing entry.

// Portal countries missing from countriesInformation.json.
export const EXTRA_COUNTRY_CODES = { "Costa Rica": "CR", Palestine: "PS" };

export function normalizeForCompare(name) {
  return String(name ?? "").replace(/\s+/g, " ").trim().toLocaleLowerCase("nb");
}

export function splitKey(key) {
  const i = key.indexOf("|");
  return { countryCode: key.slice(0, i), name: key.slice(i + 1) };
}

/** Country code -> portal country name. */
export function buildCountryIndex(portalUniversities, countryCodesEn) {
  const byCode = {};
  for (const country of Object.keys(portalUniversities)) {
    const code = countryCodesEn[country] || EXTRA_COUNTRY_CODES[country];
    if (code) byCode[code] = country;
  }
  return byCode;
}

/** Exact (case- and space-insensitive) matches on original or English name. */
export function findExactMatches(dbhKey, portalUniversities, countryByCode) {
  const { countryCode, name } = splitKey(dbhKey);
  const country = countryByCode[countryCode];
  if (!country) return [];
  const wanted = normalizeForCompare(name);
  const hits = [];
  for (const [key, info] of Object.entries(portalUniversities[country] || {})) {
    const names = [key, info.original_name, info.english_name].map(normalizeForCompare);
    if (names.includes(wanted)) hits.push({ country, university: key });
  }
  return hits;
}

/** Add exact matches for unmapped names. Returns the new mapping and what was added. */
export function seedMapping(mapping, dbhKeys, portalUniversities, countryByCode) {
  const next = { ...mapping };
  const added = [];
  const ambiguous = [];
  for (const key of dbhKeys) {
    if (key in next) continue;
    const hits = findExactMatches(key, portalUniversities, countryByCode);
    if (hits.length === 1) {
      next[key] = hits[0];
      added.push(key);
    } else if (hits.length > 1) {
      ambiguous.push({ key, hits });
    }
  }
  return { mapping: sortKeys(next), added, ambiguous };
}

// Character bigram (Dice) similarity, accents and case ignored. Only used to
// rank suggestions in the report.
function bigrams(text) {
  const clean = text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  const grams = new Map();
  for (let i = 0; i < clean.length - 1; i++) {
    const g = clean.slice(i, i + 2);
    grams.set(g, (grams.get(g) || 0) + 1);
  }
  return { grams, size: Math.max(0, clean.length - 1) };
}

export function similarity(a, b) {
  const A = bigrams(a);
  const B = bigrams(b);
  if (!A.size || !B.size) return 0;
  let overlap = 0;
  for (const [g, n] of A.grams) overlap += Math.min(n, B.grams.get(g) || 0);
  return (2 * overlap) / (A.size + B.size);
}

export function suggestMatches(dbhKey, portalUniversities, countryByCode, limit = 3) {
  const { countryCode, name } = splitKey(dbhKey);
  const country = countryByCode[countryCode];
  if (!country) return [];
  return Object.entries(portalUniversities[country] || {})
    .map(([key, info]) => ({
      university: key,
      score: Math.max(
        similarity(name, key),
        similarity(name, info.english_name || ""),
        similarity(name, info.original_name || ""),
      ),
    }))
    .filter((s) => s.score >= 0.35)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/**
 * Check the mapping against the portal and DBH data.
 * errors: entries pointing at a portal university that does not exist.
 * stale: mapped DBH names that are no longer in the DBH data.
 * shared: portal universities with more than one DBH name.
 */
export function checkMapping(mapping, dbhKeys, portalUniversities) {
  const known = new Set(dbhKeys);
  const errors = [];
  const stale = [];
  const targets = {};
  for (const [key, target] of Object.entries(mapping)) {
    if (!known.has(key)) stale.push(key);
    if (target === null) continue;
    if (!target || !portalUniversities[target.country]?.[target.university]) {
      errors.push({ key, target });
      continue;
    }
    const id = `${target.country}|${target.university}`;
    (targets[id] ||= []).push(key);
  }
  const shared = Object.entries(targets)
    .filter(([, keys]) => keys.length > 1)
    .map(([target, keys]) => ({ target, keys }));
  return { errors, stale, shared };
}

/** DBH keys that need a decision: not in the mapping at all. */
export function unmatchedKeys(mapping, dbhKeys) {
  return dbhKeys.filter((key) => !(key in mapping));
}

/** Invert the mapping: "country|university" -> [DBH keys]. */
export function invertMapping(mapping) {
  const out = {};
  for (const [key, target] of Object.entries(mapping)) {
    if (!target) continue;
    (out[`${target.country}|${target.university}`] ||= []).push(key);
  }
  return out;
}

export function sortKeys(obj) {
  return Object.fromEntries(
    Object.entries(obj).sort(([a], [b]) => a.localeCompare(b, "nb")),
  );
}
