// Search suggestions and study shortcuts for the front page. The values match
// what the exchange table filters on, so a picked suggestion always gives hits.

const shortUniversity = (name) => String(name || "").split("(")[0].trim();

// countries: translated names. universities and studies: raw values from the
// exchanges. types: { country, university, study } -> label shown to the right.
export function buildSuggestions({ countries, universities, studies }, types) {
  const seen = new Set();
  const list = [];
  const add = (label, field, type) => {
    if (!label || seen.has(label)) return;
    seen.add(label);
    list.push({ label, field, type });
  };
  countries.forEach((c) => add(c, "country", types.country));
  universities.forEach((u) => add(shortUniversity(u), "university", types.university));
  studies.forEach((s) => add(s, "study", types.study));
  return list;
}

// Matches that start with the typed text come first.
export function filterSuggestions(suggestions, input, limit = 8) {
  const q = String(input || "").trim().toLowerCase();
  if (!q) return [];
  const starts = [];
  const contains = [];
  for (const s of suggestions) {
    const i = s.label.toLowerCase().indexOf(q);
    if (i === 0) starts.push(s);
    else if (i > 0) contains.push(s);
  }
  return [...starts, ...contains].slice(0, limit);
}

// "Datateknologi (Master 5 år)" -> "Datateknologi", for a compact button.
export function shortStudy(name) {
  return String(name || "").replace(/\s*\([^)]*\)\s*$/, "");
}
