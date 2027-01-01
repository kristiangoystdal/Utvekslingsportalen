// Visitors who are not logged in read a snapshot of the public data that is
// built into Firebase Hosting at deploy time (compressed, and far cheaper than
// database downloads). Logged-in users read the database, so they always see
// their own changes. See scripts/data/writeSnapshot.js.
import { getAuth } from "firebase/auth";

export const SNAPSHOT_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export async function useSnapshot() {
  try {
    const auth = getAuth();
    await auth.authStateReady();
    return !auth.currentUser;
  } catch {
    return false;
  }
}

// Returns null when there is no snapshot (dev server, failed build step), so
// callers can fall back to the database.
export async function fetchSnapshot(name) {
  try {
    const res = await fetch(`/data/${name}.json`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export function readStored(key) {
  try {
    const entry = JSON.parse(localStorage.getItem(key));
    if (!entry) return null;
    if (Date.now() - entry.time > SNAPSHOT_TTL_MS) {
      localStorage.removeItem(key);
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
}

export function writeStored(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ time: Date.now(), data }));
  } catch {
    // Storage full or blocked: fine, just don't cache.
  }
}

export function clearStored(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage blocked: nothing to clear.
  }
}
