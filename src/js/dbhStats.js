// Read-side helpers for the DBH (HK-dir) exchange statistics.
//
// The numbers are kept apart from user-submitted exchanges: nothing here
// touches Firebase, and they are never added to the portal's own counts.
//
// Entries in exchangeStats.json are [period total, ...one value per year].
// null means DBH hid the number (1–2) and must be shown as "for få til å
// vises", never as 0. 0 means there were none. A DBH name missing from a
// scope also means none.

let loading = null;

/** Lazy-load stats + mapping so they stay out of the main bundle. */
export function loadDbhData() {
  loading ||= Promise.all([
    import("../data/dbh/exchangeStats.json"),
    import("../data/dbh/universityMapping.json"),
  ]).then(([stats, mapping]) => {
    const data = { stats: stats.default, mapping: mapping.default.universities };
    data.byPortalUniversity = invertMapping(data.mapping);
    return data;
  });
  return loading;
}

/** "country|university" -> [DBH keys]. */
export function invertMapping(mapping) {
  const out = {};
  for (const [key, target] of Object.entries(mapping)) {
    if (!target) continue;
    (out[`${target.country}|${target.university}`] ||= []).push(key);
  }
  return out;
}

/**
 * Combine several DBH entries for the same portal university (DBH sometimes
 * spells a name two ways). Hidden parts can't be added, so a sum with any
 * hidden part is a lower bound ("minst"), and all-hidden stays hidden.
 */
export function combineEntries(entries, length) {
  const size = length ?? entries[0]?.length ?? 0;
  return Array.from({ length: size }, (_, i) => {
    const values = entries.map((e) => (e ? e[i] : 0));
    const visible = values.filter((v) => v !== null);
    const sum = visible.reduce((a, b) => a + b, 0);
    const someHidden = visible.length < values.length;
    // Nothing visible, or "0 + hidden": the real number is 1–2, so hidden.
    if (someHidden && sum === 0) return { value: null, atLeast: false };
    return { value: sum, atLeast: someHidden };
  });
}

/**
 * Numbers for one portal university in one scope ("all" or an institution).
 * Returns null when the university has no DBH mapping at all.
 */
export function universityStats(data, country, university, scope = "all") {
  const keys = data.byPortalUniversity[`${country}|${university}`];
  if (!keys?.length) return null;
  const years = data.stats.years;
  const entries = keys.map((k) => data.stats.scopes[scope]?.universities[k] ?? null);
  const [total, ...perYear] = combineEntries(entries, years.length + 1);
  return {
    keys,
    total,
    years: years.map((year, i) => ({ year, ...perYear[i] })),
  };
}

/**
 * Which Norwegian institutions sent people to this university. Visible
 * totals sorted high to low, plus how many had too few to show.
 */
export function institutionBreakdown(data, keys) {
  const visible = [];
  let hidden = 0;
  for (const [scope, info] of Object.entries(data.stats.institutions)) {
    const entries = keys.map((k) => data.stats.scopes[scope]?.universities[k] ?? null);
    if (entries.every((e) => e === null)) continue; // sent nobody there
    const [total] = combineEntries(entries, 1);
    if (total.value === null) hidden += 1;
    else visible.push({ key: scope, name: info.name, inPortal: info.inPortal, ...total });
  }
  visible.sort((a, b) => b.value - a.value || a.key.localeCompare(b.key, "nb"));
  return { visible, hidden };
}

/** Institutions with anything to show, portal institutions first. */
export function institutionOptions(data) {
  const options = Object.entries(data.stats.institutions)
    .filter(([key]) => (data.stats.scopes[key]?.total[0] ?? 0) > 0)
    .map(([key, info]) => ({ key, ...info }));
  const portal = options.filter((o) => o.inPortal).sort((a, b) => a.key.localeCompare(b.key, "nb"));
  const others = options.filter((o) => !o.inPortal).sort((a, b) => a.name.localeCompare(b.name, "nb"));
  return [...portal, ...others];
}

/**
 * Most visited universities in a scope. DBH spellings mapped to the same
 * portal university are combined. Hidden totals can't be ranked and are
 * left out; non-institutions (country names, "Ukjent") were removed when the
 * data was fetched.
 */
export function topUniversities(data, scope = "all", limit = 10) {
  const universities = data.stats.scopes[scope]?.universities || {};
  const groups = new Map();
  for (const key of Object.keys(universities)) {
    const target = data.mapping[key];
    const id = target ? `${target.country}|${target.university}` : `dbh:${key}`;
    if (!groups.has(id)) groups.set(id, { target: target || null, keys: [] });
    groups.get(id).keys.push(key);
  }
  const rows = [];
  for (const { target, keys } of groups.values()) {
    // Include every DBH spelling of a mapped university, also ones this
    // scope has no row for (they count as 0).
    const allKeys = target ? data.byPortalUniversity[`${target.country}|${target.university}`] : keys;
    const [total] = combineEntries(allKeys.map((k) => universities[k] ?? null), 1);
    if (!total.value) continue;
    const [countryCode, dbhName] = splitKey(keys[0]);
    rows.push({ countryCode, dbhName, portal: target, keys: allKeys, ...total });
  }
  rows.sort((a, b) => b.value - a.value || a.dbhName.localeCompare(b.dbhName, "nb"));
  return rows.slice(0, limit);
}

/** Most visited countries in a scope (from the country-level query). */
export function topCountries(data, scope = "all", limit = 10) {
  const countries = data.stats.scopes[scope]?.countries || {};
  return Object.entries(countries)
    .filter(([, entry]) => entry[0])
    .map(([code, entry]) => ({ countryCode: code, dbhName: data.stats.countryNames[code] || code, value: entry[0], atLeast: false }))
    .sort((a, b) => b.value - a.value || a.countryCode.localeCompare(b.countryCode))
    .slice(0, limit);
}

/** Counts of destinations with at least one stay (hidden rows count: they mean 1–2). */
export function destinationCounts(data, scope = "all") {
  const s = data.stats.scopes[scope];
  if (!s) return { countries: 0, universities: 0 };
  const nonZero = (entries) => Object.values(entries).filter((e) => e[0] !== 0).length;
  return { countries: nonZero(s.countries), universities: nonZero(s.universities) };
}

function splitKey(key) {
  const i = key.indexOf("|");
  return [key.slice(0, i), key.slice(i + 1)];
}
