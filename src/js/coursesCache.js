import { getDatabase, ref as dbRef, child, get } from "firebase/database";
import { useSnapshot, fetchSnapshot, readStored, writeStored, clearStored } from "./publicData.js";
import { getExchangesData } from "./exchangesCache.js";

const STORED_KEY = "courses_snapshot_v1";
const CACHE_KEY = "courses_cache_v1";
const CACHE_TIME_KEY = "courses_cache_time_v1";
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

export function readCachedCourses() {
  try {
    const cachedData = sessionStorage.getItem(CACHE_KEY);
    const cachedTime = sessionStorage.getItem(CACHE_TIME_KEY);

    if (!cachedData || !cachedTime) return null;

    const age = Date.now() - Number(cachedTime);

    if (age > CACHE_TTL_MS) {
      sessionStorage.removeItem(CACHE_KEY);
      sessionStorage.removeItem(CACHE_TIME_KEY);
      return null;
    }

    return JSON.parse(cachedData);
  } catch (error) {
    console.error("Error reading cached courses:", error);
    return null;
  }
}

export function writeCachedCourses(data) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(data));
    sessionStorage.setItem(CACHE_TIME_KEY, String(Date.now()));
  } catch (error) {
    console.error("Error writing cached courses:", error);
  }
}

export function clearCachedCourses() {
  clearStored(STORED_KEY);
  sessionStorage.removeItem(CACHE_KEY);
  sessionStorage.removeItem(CACHE_TIME_KEY);
}

// live: skip the snapshot and read the database.
export async function getCoursesData({ live = false } = {}) {
  const snapshotMode = !live && (await useSnapshot());
  const cached = snapshotMode ? readStored(STORED_KEY) : readCachedCourses();

  if (cached) return cached;

  if (snapshotMode) {
    const data = await fetchSnapshot("courses");
    if (data) {
      writeStored(STORED_KEY, data);
      return data;
    }
  }

  const db = getDatabase();
  const snapshot = await get(child(dbRef(db), "courses"));

  if (!snapshot.exists()) {
    console.error("No courses found");
    return {};
  }

  const courses = snapshot.val();
  if (snapshotMode) writeStored(STORED_KEY, courses);
  else writeCachedCourses(courses);

  return courses;
}

export async function refreshCoursesData() {
  clearCachedCourses();
  return await getCoursesData({ live: true });
}

export async function getCoursesForExchange(exchangeId) {
  const db = getDatabase();
  const snapshot = await get(child(dbRef(db), `courses/${exchangeId}`));
  return snapshot.exists() ? snapshot.val() : null;
}

// Flattens the courses database into unique (code, name) pairs for use as
// autocomplete suggestions: one list for exchange-university courses and
// one for home-university courses (the ones being replaced).
//
// Both lists are scoped to courses logged against the matching exchange
// (host) university / home university, since course codes only make sense
// within the university that assigned them.
export async function getCourseSuggestions({ university, homeUniversity } = {}) {
  const [coursesByExchangeId, exchanges] = await Promise.all([
    getCoursesData(),
    getExchangesData(),
  ]);

  const toArray = (obj) => (Array.isArray(obj) ? obj : Object.values(obj || {}));
  const exchangeMap = new Map();
  const homeMap = new Map();

  for (const exchangeId in coursesByExchangeId) {
    const exchange = exchanges[exchangeId];
    if (university && exchange?.university !== university) continue;
    if (homeUniversity && exchange?.homeUniversity !== homeUniversity) continue;

    const courses = coursesByExchangeId[exchangeId];
    if (!courses) continue;

    const allCourses = [...toArray(courses.Høst), ...toArray(courses.Vår)];

    for (const course of allCourses) {
      if (!course) continue;

      const code = (course.courseCode || "").trim();
      const name = (course.courseName || "").trim();
      const ects = (course.ECTSPoints || "").toString().trim();
      if ((code || name) && !exchangeMap.has(code || name)) {
        exchangeMap.set(code || name, { code, name, ects });
      }

      const replacedCode = (course.replacedCourseCode || "").trim();
      const replacedName = (course.replacedCourseName || "").trim();
      if ((replacedCode || replacedName) && !homeMap.has(replacedCode || replacedName)) {
        homeMap.set(replacedCode || replacedName, { code: replacedCode, name: replacedName });
      }
    }
  }

  return {
    exchangeCourses: Array.from(exchangeMap.values()),
    homeCourses: Array.from(homeMap.values()),
  };
}

const IDS_CACHE_KEY = "course_ids_cache_v1";

// Ids of exchanges that have at least one course, without downloading the
// courses themselves (~20 kB instead of ~1.3 MB). Uses the REST API's
// shallow mode, which the JS SDK doesn't offer. Empty nodes don't exist in
// the Realtime Database, so every key here has courses. Returns null if the
// request fails, so callers can fall back to counting everything.
export async function getExchangeIdsWithCourses() {
  try {
    const cached = sessionStorage.getItem(IDS_CACHE_KEY);
    if (cached) {
      const { time, ids } = JSON.parse(cached);
      if (Date.now() - time < CACHE_TTL_MS) return new Set(ids);
    }
  } catch {
    // Ignore a broken cache entry.
  }

  try {
    if (await useSnapshot()) {
      const snapshotIds = await fetchSnapshot("course-ids");
      if (snapshotIds) return new Set(snapshotIds);
    }

    const base = import.meta.env.VITE_FIREBASE_DATABASE_URL.replace(/\/$/, "");
    const res = await fetch(`${base}/courses.json?shallow=true`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ids = Object.keys((await res.json()) || {});
    try {
      sessionStorage.setItem(IDS_CACHE_KEY, JSON.stringify({ time: Date.now(), ids }));
    } catch {
      // Storage full or blocked: fine, just don't cache.
    }
    return new Set(ids);
  } catch (error) {
    console.error("Could not load exchange ids with courses:", error);
    return null;
  }
}
