// The list of question categories.
// "key" matches the file name in assets/questions/ (for example music -> music.json).
// "label" is shown on the Players screen; "short" is shown in the small chip during a game.

export const MIXED = 'mixed'; // special value meaning "all categories"

export const CATEGORIES = [
  { key: 'music', label: 'Music', short: 'Music' },
  { key: 'film-tv', label: 'Film & TV', short: 'Film & TV' },
  { key: 'sport', label: 'Sport', short: 'Sport' },
  { key: 'science-inventions', label: 'Science & Inventions', short: 'Science' },
  { key: 'history-events', label: 'History & Events', short: 'History' },
  { key: 'geography', label: 'Geography', short: 'Geography' },
  { key: 'south-africa', label: 'South Africa', short: 'South Africa' },
  { key: 'general-knowledge', label: 'General Knowledge', short: 'General' },
];

// Find the on-screen name for a category key (short = the compact version)
export function categoryLabel(key, { short = false } = {}) {
  if (key === MIXED) return 'Mixed';
  const found = CATEGORIES.find((c) => c.key === key);
  if (!found) return key;
  return short ? found.short : found.label;
}
