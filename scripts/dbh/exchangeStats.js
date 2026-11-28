// Pure helpers for turning DBH table 142 (student exchange) into the static
// stats file. No network or file access here so it can be unit tested.
//
// What the numbers count: DBH registers one row per student per semester
// abroad. Spring + autumn add up to the year, and years add up to the
// period total, so a full-year exchange is counted twice. The UI must call
// them "utvekslingsopphold (telt per semester)", not students.

export const TABLE_ID = 142;
export const YEARS = ["2021", "2022", "2023", "2024", "2025"];

export const SOURCE = {
  name: "DBH, HK-dir",
  url: "https://dbh.hkdir.no/",
  api: "https://dbh.hkdir.no/api/Tabeller/hentJSONTabellData",
  table: TABLE_ID,
  license: "NLOD 2.0",
  licenseUrl: "https://data.norge.no/nlod/no/2.0",
  measure: "Utreisende utvekslingsopphold fra norske institusjoner, telt per semester",
};

// DBH institution code -> portal home university key (src/data/homeUniversities.json).
// INN is two codes: Høgskolen i Innlandet (0264) became Universitetet i
// Innlandet (1177) during the period, so they are queried together.
export const PORTAL_INSTITUTIONS = {
  NTNU: ["1150"],
  UiO: ["1110"],
  UiB: ["1120"],
  UiT: ["1130"],
  UiS: ["1160"],
  UiA: ["1171"],
  NMBU: ["1173"],
  Nord: ["1174"],
  OsloMet: ["1175"],
  USN: ["1176"],
  INN: ["1177", "0264"],
  HVL: ["0238"],
  HiØ: ["0256"],
  NHH: ["1240"],
  BI: ["8241"],
  Kristiania: ["8253"],
};

// Rows whose "institution" is not a real institution. Rows where the name is
// just the country name are detected in isNonInstitution().
export const NON_INSTITUTION_NAMES = new Set(["ukjent", "unknown"]);

const LEVELS = {
  total: [],
  country: ["Landkode"],
  university: ["Utvekslingsinstitusjon", "Landkode"],
};

export class DbhDataError extends Error {
  constructor(message) {
    super(message);
    this.name = "DbhDataError";
  }
}

/** Build one table 142 request body. */
export function buildQuery({ groupBy, institutionCodes = null, years = YEARS }) {
  const filter = [
    { variabel: "Årstall", selection: { filter: "item", values: years } },
    { variabel: "Type", selection: { filter: "item", values: ["NORSK"] } },
  ];
  if (institutionCodes) {
    filter.push({
      variabel: "Institusjonskode",
      selection: { filter: "item", values: institutionCodes },
    });
  }
  // The API needs at least one groupBy column. "Type" is filtered to a single
  // value, so grouping on it gives one grand-total row.
  return {
    tabell_id: TABLE_ID,
    api_versjon: 1,
    kodetekst: "J",
    groupBy: groupBy.length ? groupBy : ["Type"],
    filter,
  };
}

/**
 * Every query the stats file needs. Totals at each level come from their own
 * coarser query; hidden rows are never summed.
 *
 * scope "all": all Norwegian institutions together.
 * scope "perInstitution": grouped by Institusjonskode, one scope per code.
 * scope "<portal key>": institutions made of several codes (INN), filtered
 *   on all codes and aggregated by DBH.
 */
export function buildQueryPlan(portalInstitutions = PORTAL_INSTITUTIONS) {
  const scopes = [{ scope: "all", codes: null, byInstitution: false }];
  scopes.push({ scope: "perInstitution", codes: null, byInstitution: true });
  for (const [key, codes] of Object.entries(portalInstitutions)) {
    if (codes.length > 1) scopes.push({ scope: key, codes, byInstitution: false });
  }

  const plan = [];
  for (const s of scopes) {
    for (const [level, dims] of Object.entries(LEVELS)) {
      for (const byYear of [false, true]) {
        const groupBy = [
          ...(s.byInstitution ? ["Institusjonskode"] : []),
          ...dims,
          ...(byYear ? ["Årstall"] : []),
        ];
        plan.push({
          id: `${s.scope}:${level}:${byYear ? "year" : "period"}`,
          scope: s.scope,
          level,
          byYear,
          byInstitution: s.byInstitution,
          body: buildQuery({ groupBy, institutionCodes: s.codes }),
        });
      }
    }
  }
  return plan;
}

/**
 * DBH hides counts below 3 and returns them as "0". A row only exists when
 * there was at least one exchange, so "0" always means hidden, never zero.
 * Returns null for hidden values.
 */
export function parseCount(value) {
  const text = String(value ?? "").trim();
  if (!/^\d+$/.test(text)) {
    throw new DbhDataError(`Ugyldig antall fra DBH: ${JSON.stringify(value)}`);
  }
  const n = Number(text);
  return n === 0 ? null : n;
}

export function normalizeName(name) {
  return String(name ?? "").replace(/\s+/g, " ").trim();
}

/** True for rows that name a country or "Ukjent" instead of an institution. */
export function isNonInstitution(row) {
  const name = normalizeName(row.Utvekslingsinstitusjon).toLowerCase();
  if (!name) return true;
  if (NON_INSTITUTION_NAMES.has(name)) return true;
  return name === normalizeName(row.Land).toLowerCase();
}

export function universityKey(row) {
  return `${normalizeName(row.Landkode)}|${normalizeName(row.Utvekslingsinstitusjon)}`;
}

const REQUIRED_FIELDS = {
  total: ["Antall totalt"],
  country: ["Antall totalt", "Landkode", "Land"],
  university: ["Antall totalt", "Landkode", "Land", "Utvekslingsinstitusjon"],
};

/** Throw unless the response is a non-empty array with the expected fields. */
export function validateRows(rows, query) {
  if (!Array.isArray(rows)) {
    throw new DbhDataError(`${query.id}: svaret er ikke en liste`);
  }
  if (rows.length === 0) {
    throw new DbhDataError(`${query.id}: tomt svar fra DBH`);
  }
  const fields = [
    ...REQUIRED_FIELDS[query.level],
    ...(query.byYear ? ["Årstall"] : []),
    ...(query.byInstitution ? ["Institusjonskode", "Institusjonsnavn"] : []),
  ];
  for (const row of rows) {
    for (const field of fields) {
      if (!(field in row)) {
        throw new DbhDataError(`${query.id}: feltet "${field}" mangler i svaret`);
      }
    }
    if (query.byYear && !YEARS.includes(String(row.Årstall))) {
      throw new DbhDataError(`${query.id}: uventet årstall ${row.Årstall}`);
    }
  }
}

// [period total, ...one value per year].
// DBH only returns rows where something happened, and returns "0" for hidden
// counts. So a missing row is a real zero, and "0" becomes null (hidden).
// Example: a university with rows for 2022 ("0") and 2025 ("17") is stored
// as 2021 = 0 (none), 2022 = null (1–2), 2025 = 17.
function emptyEntry() {
  return [0, ...YEARS.map(() => 0)];
}

function scopeFor(scopes, key) {
  if (!scopes[key]) scopes[key] = { total: emptyEntry(), countries: {}, universities: {} };
  return scopes[key];
}

function setValue(entry, row, byYear, id) {
  const index = byYear ? 1 + YEARS.indexOf(String(row.Årstall)) : 0;
  if (entry.filled?.has(index)) {
    throw new DbhDataError(`${id}: samme rad kom to ganger (${JSON.stringify(row)})`);
  }
  entry[index] = parseCount(row["Antall totalt"]);
  // Track which slots came from a row, to catch duplicates. Not serialized.
  if (!entry.filled) Object.defineProperty(entry, "filled", { value: new Set(), enumerable: false });
  entry.filled.add(index);
}

/**
 * Combine all query results into the stats file structure.
 * results: [{ query, rows }]
 */
export function assembleStats(results, { fetchedAt, portalInstitutions = PORTAL_INSTITUTIONS }) {
  const codeToPortal = {};
  for (const [key, codes] of Object.entries(portalInstitutions)) {
    for (const code of codes) codeToPortal[code] = key;
  }
  const mergedCodes = new Set(
    Object.values(portalInstitutions).filter((c) => c.length > 1).flat(),
  );

  const scopes = {};
  const institutions = {};
  const countryNames = {};
  const codeNames = {};

  for (const { query, rows } of results) {
    validateRows(rows, query);

    for (const row of rows) {
      let scopeKey = query.scope;
      if (query.byInstitution) {
        const code = normalizeName(row.Institusjonskode);
        codeNames[code] ||= normalizeName(row.Institusjonsnavn);
        // Codes that are part of a merged institution get their own,
        // DBH-aggregated scope; skip their single-code rows.
        if (mergedCodes.has(code)) continue;
        scopeKey = codeToPortal[code] || code;
        institutions[scopeKey] ||= {
          name: normalizeName(row.Institusjonsnavn),
          codes: [code],
          inPortal: Boolean(codeToPortal[code]),
        };
      }

      const scope = scopeFor(scopes, scopeKey);
      if (query.level === "total") {
        setValue(scope.total, row, query.byYear, query.id);
        continue;
      }

      const cc = normalizeName(row.Landkode);
      countryNames[cc] ||= normalizeName(row.Land);

      if (query.level === "country") {
        scope.countries[cc] ||= emptyEntry();
        setValue(scope.countries[cc], row, query.byYear, query.id);
        continue;
      }

      // university level: country names and "Ukjent" stay out of the
      // university view. They are still part of country and total numbers,
      // which come from their own queries.
      if (isNonInstitution(row)) continue;
      const key = universityKey(row);
      scope.universities[key] ||= emptyEntry();
      setValue(scope.universities[key], row, query.byYear, query.id);
    }
  }

  for (const [key, codes] of Object.entries(portalInstitutions)) {
    if (codes.length > 1 && scopes[key]) {
      // First code is the current institution; the rest are predecessors.
      institutions[key] = {
        name: codeNames[codes[0]] || key,
        codes,
        inPortal: true,
        includes: codes.slice(1).map((c) => codeNames[c]).filter(Boolean),
      };
    }
  }

  return {
    source: SOURCE,
    fetchedAt,
    years: YEARS.map(Number),
    columns: ["total", ...YEARS],
    note: "null = skjult av DBH (1–2), vises som «for få til å vises». 0 = ingen opphold (DBH har ingen rad).",
    institutions: sortObject(institutions),
    countryNames: sortObject(countryNames),
    scopes: sortScopes(scopes),
  };
}

/**
 * Sanity checks on the finished file. Throws so the caller keeps the previous
 * file. maxDrop: refuse if the national total shrinks by more than this share.
 */
export function validateStats(stats, previous = null, { maxDrop = 0.5 } = {}) {
  const all = stats.scopes.all;
  if (!all) throw new DbhDataError('Mangler scope "all"');
  const [total, ...years] = all.total;
  if (!total) throw new DbhDataError("Totalen for alle institusjoner er tom");
  years.forEach((value, i) => {
    if (!value) throw new DbhDataError(`Totalen for ${YEARS[i]} mangler`);
  });
  if (Object.keys(all.universities).length < 100) {
    throw new DbhDataError(
      `Bare ${Object.keys(all.universities).length} universiteter i svaret, forventet langt flere`,
    );
  }
  for (const [key, codes] of Object.entries(PORTAL_INSTITUTIONS)) {
    if (!stats.scopes[key]) {
      throw new DbhDataError(`Ingen data for ${key} (${codes.join(", ")})`);
    }
  }
  const previousTotal = previous?.scopes?.all?.total?.[0];
  if (previousTotal && total < previousTotal * (1 - maxDrop)) {
    throw new DbhDataError(
      `Totalen falt fra ${previousTotal} til ${total}. Sjekk DBH før dataene erstattes.`,
    );
  }
}

function sortObject(obj) {
  return Object.fromEntries(
    Object.entries(obj).sort(([a], [b]) => a.localeCompare(b, "nb")),
  );
}

function sortScopes(scopes) {
  const keys = Object.keys(scopes).sort((a, b) =>
    a === "all" ? -1 : b === "all" ? 1 : a.localeCompare(b, "nb"),
  );
  return Object.fromEntries(
    keys.map((k) => [
      k,
      {
        total: scopes[k].total,
        countries: sortObject(scopes[k].countries),
        universities: sortObject(scopes[k].universities),
      },
    ]),
  );
}
