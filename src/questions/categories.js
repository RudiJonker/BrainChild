// The list of question categories.
// "key" matches the file name in assets/questions/ (for example music -> music.json).
// "label" is what the app shows on screen.

export const MIXED = 'mixed'; // special value meaning "all categories"

export const CATEGORIES = [
  { key: 'music', label: 'Music' },
  { key: 'film-tv', label: 'Film & TV' },
  { key: 'sport', label: 'Sport' },
  { key: 'science-inventions', label: 'Science & Inventions' },
  { key: 'history-events', label: 'History & Events' },
  { key: 'geography', label: 'Geography' },
  { key: 'south-africa', label: 'South Africa' },
  { key: 'general-knowledge', label: 'General Knowledge' },
];

// Find the on-screen name for a category key
export function categoryLabel(key) {
  if (key === MIXED) return 'Mixed';
  const found = CATEGORIES.find((c) => c.key === key);
  return found ? found.label : key;
}
