// Checklist state for the "Før du drar" page. Stored only in the browser
// (localStorage), never in Firebase.

export const CHECKLIST_KEY = "beforeYouGoChecklist_v1";

export const CHECKLIST_ITEMS = [
  { id: "application", homeUniversityPicker: true },
  { id: "approval", internal: [{ to: "/utvekslinger", label: "seeExchanges" }, { to: "/kurs", label: "seeCourses" }] },
  { id: "funding", links: ["lanekassen"] },
  { id: "visa", links: ["udTravelInfo"] },
  { id: "insurance", links: ["navAbroad"] },
  { id: "healthCard", links: ["healthCard"] },
  { id: "housing", internal: [{ to: "/erfaringer", label: "seeExperiences" }] },
  { id: "travel", links: ["udTravelInfo", "travelRegistration"] },
];

export function loadChecked(storage = globalThis.localStorage) {
  try {
    const parsed = JSON.parse(storage?.getItem(CHECKLIST_KEY) || "[]");
    const known = new Set(CHECKLIST_ITEMS.map((i) => i.id));
    return Array.isArray(parsed) ? parsed.filter((id) => known.has(id)) : [];
  } catch {
    return [];
  }
}

export function saveChecked(ids, storage = globalThis.localStorage) {
  try {
    storage?.setItem(CHECKLIST_KEY, JSON.stringify([...new Set(ids)]));
  } catch {
    // Storage blocked or full: the checklist still works for this visit.
  }
}

export const HOME_UNIVERSITY_KEY = "beforeYouGoHomeUniversity_v1";

/** Which home institution to show first: saved choice, then the profile. */
export function pickHomeUniversity(available, { saved, profile } = {}) {
  if (saved && available.includes(saved)) return saved;
  if (profile) {
    // Profiles store the key ("NTNU") or the full name ending in "(NTNU)".
    const key = available.find((k) => profile === k || profile.endsWith(`(${k})`));
    if (key) return key;
  }
  return "";
}
