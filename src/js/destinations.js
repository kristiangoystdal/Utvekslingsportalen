// Data for the country pages (/land) and home institution pages (/skole).
// Slugs come from the Norwegian names, since that is what people search for.
import countriesInformation from "../data/countriesInformation.json";
import universitiesData from "../data/universities.json";
import homeUniversities from "../data/homeUniversities.json";
import countryNamesNo from "../languages/no/countries.json";

const EXTRA_COUNTRY_CODES = { "Costa Rica": "CR", Palestine: "PS" };

export function slugify(text) {
  return text
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/ø/g, "o")
    .replace(/å/g, "a")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const COUNTRIES = Object.keys(universitiesData.universities)
  .filter((key) => key !== "Norway")
  .map((key) => ({
    key,
    slug: slugify(countryNamesNo[key] || key),
    code: countriesInformation.countryCodes.en[key] || EXTRA_COUNTRY_CODES[key] || null,
  }));

export const SCHOOLS = Object.entries(homeUniversities).map(([key, fullName]) => ({
  key,
  slug: slugify(key),
  fullName,
  name: fullName.replace(/\s*\([^)]*\)\s*$/, ""),
}));

export const countryBySlug = (slug) => COUNTRIES.find((c) => c.slug === slug) || null;
export const schoolBySlug = (slug) => SCHOOLS.find((s) => s.slug === slug) || null;

const list = (value) => (value ? Object.values(value).filter(Boolean) : []);

/**
 * Every course swap shared in the portal, with where it was taken and by
 * students from which home institution. Split exchanges follow the same rule
 * as countPortalExchanges: autumn is the first university, spring the second.
 */
export function courseSwaps(exchanges, coursesById) {
  const out = [];
  for (const [id, ex] of Object.entries(exchanges || {})) {
    if (!ex) continue;
    const c = coursesById?.[id] || ex.courses || {};
    const spring = list(c.Vår);
    const split = !ex.sameUniversity && spring.length > 0;
    const add = (courses, country, university) => {
      for (const course of courses) {
        out.push({ exchangeId: id, country, university, homeUniversity: ex.homeUniversity || "", course });
      }
    };
    add(list(c.Høst), ex.country, ex.university);
    add(spring, split ? ex.secondCountry : ex.country, split ? ex.secondUniversity : ex.university);
    add(list(c.Sommer), ex.country, ex.university);
  }
  return out;
}

const text = (value) => (value || "").toString().trim();

/** Swaps grouped by the home course they replaced, most shared first. */
export function groupByHomeCourse(swaps) {
  const groups = new Map();
  for (const swap of swaps) {
    const code = text(swap.course.replacedCourseCode).toUpperCase();
    const name = text(swap.course.replacedCourseName);
    const taken = text(swap.course.courseName) || text(swap.course.courseCode);
    if ((!code && !name) || !taken) continue;
    const key = `${swap.homeUniversity}|${code || name.toLowerCase()}`;
    if (!groups.has(key)) {
      groups.set(key, { key, code, name, homeUniversity: swap.homeUniversity, exchanges: new Set(), taken: new Map() });
    }
    const group = groups.get(key);
    group.exchanges.add(swap.exchangeId);
    group.taken.set(`${taken.toLowerCase()}|${swap.university}`, { name: taken, university: swap.university, country: swap.country });
  }
  return [...groups.values()]
    .map((g) => ({ ...g, count: g.exchanges.size, taken: [...g.taken.values()] }))
    .sort((a, b) => b.count - a.count || (a.code || a.name).localeCompare(b.code || b.name, "nb"));
}
