import { ref as dbRef, get, set } from "firebase/database";

const path = (db, uid) => dbRef(db, `users/${uid}/favoriteCourses`);

// The stored key is returned in `keyField` unless the course already has one.
export async function fetchFavoriteCourses(db, uid, keyField = "id") {
  const stored = (await get(path(db, uid))).val() || {};
  return Object.entries(stored).map(([key, course]) => ({ [keyField]: key, ...course }));
}

export async function storeFavoriteCourses(db, uid, courses) {
  await set(path(db, uid), { ...courses });
}
