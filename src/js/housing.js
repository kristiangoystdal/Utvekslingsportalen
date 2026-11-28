// Optional housing info on experiences: rent per month, currency, housing
// type and how it was found. Stored as experience.housing, only with the
// fields the author filled in. Experiences without it work as before.

export const HOUSING_TYPES = ["studentHousing", "privateApartment", "sharedFlat", "homestay", "other"];
export const FOUND_VIA = ["university", "socialMedia", "housingSite", "friends", "other"];

// Fewer rents than this for a university and currency: no summary, so a
// single person's rent can't be read off the university page.
export const MIN_RENTS_FOR_SUMMARY = 3;

// Local currency per country code, used as the default in the form.
const CURRENCY_BY_COUNTRY = {
  AR: "ARS", AT: "EUR", AU: "AUD", BA: "BAM", BE: "EUR", BG: "EUR", BR: "BRL", CA: "CAD", CH: "CHF",
  CL: "CLP", CN: "CNY", CO: "COP", CR: "CRC", CZ: "CZK", DE: "EUR", DK: "DKK", EC: "USD", EE: "EUR",
  ES: "EUR", ET: "ETB", FI: "EUR", FO: "DKK", FR: "EUR", GB: "GBP", GH: "GHS", GL: "DKK", GR: "EUR",
  HK: "HKD", HR: "EUR", HU: "HUF", ID: "IDR", IE: "EUR", IN: "INR", IS: "ISK", IT: "EUR", JP: "JPY",
  KE: "KES", KR: "KRW", KZ: "KZT", LI: "CHF", LT: "EUR", LV: "EUR", MK: "MKD", ML: "XOF", MW: "MWK",
  MX: "MXN", MY: "MYR", MZ: "MZN", NA: "NAD", NI: "NIO", NL: "EUR", NO: "NOK", NP: "NPR", NZ: "NZD",
  PA: "USD", PE: "PEN", PK: "PKR", PL: "PLN", PS: "ILS", PT: "EUR", RO: "RON", RS: "RSD", RU: "RUB",
  SE: "SEK", SG: "SGD", SI: "EUR", SK: "EUR", TH: "THB", TR: "TRY", TW: "TWD", TZ: "TZS", UG: "UGX",
  US: "USD", VN: "VND", ZA: "ZAR",
};

/** EUR, USD and NOK first, then the rest alphabetically. */
export const CURRENCIES = [
  "EUR", "USD", "NOK",
  ...[...new Set(Object.values(CURRENCY_BY_COUNTRY))].filter((c) => !["EUR", "USD", "NOK"].includes(c)).sort(),
];

export function defaultCurrency(countryCode) {
  return CURRENCY_BY_COUNTRY[countryCode] || "";
}

const MAX_RENT = 10_000_000; // high enough for KRW/VND, catches typos

/** Error key per field, empty object when the input is fine. */
export function validateHousing(form = {}) {
  const errors = {};
  const rent = form.rent;
  if (rent !== null && rent !== undefined && rent !== "") {
    const n = Number(rent);
    if (!Number.isInteger(n) || n <= 0 || n > MAX_RENT) errors.rent = "rentInvalid";
    else if (!form.currency) errors.currency = "currencyRequired";
  }
  if (form.currency && !CURRENCIES.includes(form.currency)) errors.currency = "currencyRequired";
  if (form.type && !HOUSING_TYPES.includes(form.type)) errors.type = "invalid";
  if (form.foundVia && !FOUND_VIA.includes(form.foundVia)) errors.foundVia = "invalid";
  return errors;
}

/**
 * The object to store, or null when nothing was filled in. Currency is only
 * kept together with a rent.
 */
export function normalizeHousing(form = {}) {
  const out = {};
  if (form.rent !== null && form.rent !== undefined && form.rent !== "") {
    out.rent = Number(form.rent);
    out.currency = form.currency;
  }
  if (form.type) out.type = form.type;
  if (form.foundVia) out.foundVia = form.foundVia;
  return Object.keys(out).length ? out : null;
}

export function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/**
 * Median rent per currency for one university, only for currencies with
 * at least MIN_RENTS_FOR_SUMMARY rents. Most common currency first.
 */
export function rentSummary(experiences, country, university, min = MIN_RENTS_FOR_SUMMARY) {
  const byCurrency = {};
  for (const exp of Object.values(experiences || {})) {
    if (!exp || exp.country !== country || exp.university !== university) continue;
    if (exp.status && exp.status !== "published") continue;
    const { rent, currency } = exp.housing || {};
    if (!Number.isFinite(rent) || rent <= 0 || !currency) continue;
    (byCurrency[currency] ||= []).push(rent);
  }
  return Object.entries(byCurrency)
    .filter(([, rents]) => rents.length >= min)
    .map(([currency, rents]) => ({ currency, median: median(rents), count: rents.length }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Rows for showing housing info: [{ key, label, value }]. `t` is the i18n
 * function, `locale` the number locale. Unknown values are skipped.
 */
export function housingFacts(housing, t, locale = "nb-NO") {
  if (!housing) return [];
  const rows = [];
  if (Number.isFinite(housing.rent) && housing.currency) {
    rows.push({
      key: "rent",
      label: t("experiences.housingInfo.rentLabel"),
      value: t("experiences.housingInfo.rentValue", {
        amount: housing.rent.toLocaleString(locale),
        currency: housing.currency,
      }),
    });
  }
  if (HOUSING_TYPES.includes(housing.type)) {
    rows.push({ key: "type", label: t("experiences.housingInfo.type"), value: t(`experiences.housingInfo.types.${housing.type}`) });
  }
  if (FOUND_VIA.includes(housing.foundVia)) {
    rows.push({ key: "foundVia", label: t("experiences.housingInfo.foundViaLabel"), value: t(`experiences.housingInfo.found.${housing.foundVia}`) });
  }
  return rows;
}
