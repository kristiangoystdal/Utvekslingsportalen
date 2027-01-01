// Writes the public data to dist/data/ so it is served by Firebase Hosting.
// Run after "npm run build". If it fails, the site falls back to reading the
// database directly, so the deploy is not stopped.
import { mkdirSync, writeFileSync } from "node:fs";

const base = (process.env.VITE_FIREBASE_DATABASE_URL || "").replace(/\/$/, "");
const out = new URL("../../dist/data/", import.meta.url);

async function read(path) {
  const res = await fetch(`${base}/${path}.json`);
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  const data = await res.json();
  if (!data) throw new Error(`${path}: empty`);
  return data;
}

try {
  const [exchanges, courses] = await Promise.all([read("exchanges"), read("courses")]);
  mkdirSync(out, { recursive: true });
  const write = (name, data) => writeFileSync(new URL(`${name}.json`, out), JSON.stringify(data));
  write("exchanges", exchanges);
  write("courses", courses);
  write("course-ids", Object.keys(courses));
  console.log(`Wrote snapshot: ${Object.keys(exchanges).length} exchanges, ${Object.keys(courses).length} with courses`);
} catch (error) {
  console.warn(`::warning::No data snapshot: ${error.message}`);
}
