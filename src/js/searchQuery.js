// Turns what a user typed in the exchange search into search chips.
//
// Each word becomes its own chip, so "NTNU elektronikk" means both words must
// match, not the exact phrase. Country names (also multi-word ones) become
// country chips, and input that is exactly a suggestion stays whole.

const FILLER_WORDS = new Set(["i", "in", "på", "og", "and", "of"]);
const MAX_COUNTRY_WORDS = 3;

// countryLabels: Map of lowercased country name (any language) -> label in the
// current language. suggestions: [{ label, field }].
export function parseSearch(input, { countryLabels, suggestions = [] }) {
  const trimmed = (input || "").trim();
  if (!trimmed) return [];

  const findSuggestion = (text) =>
    suggestions.find((s) => s.label.toLowerCase() === text.toLowerCase());
  const toChip = ({ label, field }) => ({ label, field });

  const whole = findSuggestion(trimmed);
  if (whole && !countryLabels.has(trimmed.toLowerCase())) return [toChip(whole)];

  const words = trimmed.split(/[\s,]+/).filter(Boolean);
  const chips = [];
  let i = 0;
  while (i < words.length) {
    let used = 0;
    for (let n = Math.min(MAX_COUNTRY_WORDS, words.length - i); n > 0; n--) {
      const label = countryLabels.get(words.slice(i, i + n).join(" ").toLowerCase());
      if (label) {
        chips.push({ label, field: "country" });
        used = n;
        break;
      }
    }
    if (!used) {
      const word = words[i];
      if (words.length === 1 || !FILLER_WORDS.has(word.toLowerCase())) {
        const match = findSuggestion(word);
        chips.push(match ? toChip(match) : { label: word, field: "text" });
      }
      used = 1;
    }
    i += used;
  }
  return chips;
}

// All course names and codes on an exchange row, lowercased, for searching.
export function courseSearchText(item) {
  return Object.values(item?.courses || {})
    .flat()
    .flatMap((c) => [c?.courseName, c?.courseCode, c?.replacedCourseName, c?.replacedCourseCode])
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}
