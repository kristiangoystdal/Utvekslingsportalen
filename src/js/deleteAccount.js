import { deleteUser } from "firebase/auth";
import { ref as dbRef, update } from "firebase/database";
import { ref as storageRef, listAll, deleteObject } from "firebase/storage";
import { getUserExperiences } from "./experiencesCache";
import { clearCachedExchanges } from "./exchangesCache";
import { clearCachedCourses } from "./coursesCache";

// Firebase only lets a user delete the login shortly after signing in.
const RECENT_LOGIN_MS = 4 * 60 * 1000;

export function hasRecentLogin(user, now = Date.now()) {
  return now - Date.parse(user?.metadata?.lastSignInTime) < RECENT_LOGIN_MS;
}

// Removes the user's content and then the login. Returns "reauth" without
// touching anything if the user has to log in again first.
export async function deleteAccount(db, user, storage) {
  if (!hasRecentLogin(user)) return "reauth";

  const uid = user.uid;
  const paths = {
    [`exchanges/${uid}`]: null,
    [`courses/${uid}`]: null,
    [`uploads/${uid}`]: null,
    [`users/${uid}`]: null,
  };
  for (const id of Object.keys((await getUserExperiences(uid)) || {})) {
    paths[`experiences/${id}`] = null;
  }

  // Uploaded files first: if this fails, the account is still there to retry.
  const { items } = await listAll(storageRef(storage, `uploads/${uid}`));
  await Promise.all(items.map((item) => deleteObject(item)));

  await update(dbRef(db), paths);
  clearCachedExchanges();
  clearCachedCourses();
  sessionStorage.removeItem("experiences_cache_v1");
  await deleteUser(user);
  return "deleted";
}
