// Loads the question files, checks them, and picks questions for a game.

import { CATEGORIES, MIXED } from './categories';

// One entry per category file. (require() needs the exact path written out.)
const FILES = {
  music: require('../../assets/questions/music.json'),
  'film-tv': require('../../assets/questions/film-tv.json'),
  sport: require('../../assets/questions/sport.json'),
  'science-inventions': require('../../assets/questions/science-inventions.json'),
  'history-events': require('../../assets/questions/history-events.json'),
  geography: require('../../assets/questions/geography.json'),
  'south-africa': require('../../assets/questions/south-africa.json'),
  'general-knowledge': require('../../assets/questions/general-knowledge.json'),
};

const REQUIRED_FIELDS = ['id', 'category', 'difficulty', 'question', 'answer'];

let questionsByCategory = null; // filled the first time it's needed

// Check every question once. Broken entries and duplicate ids are skipped
// (and listed in the development log) instead of crashing the app.
function loadAll() {
  if (questionsByCategory) return questionsByCategory;

  questionsByCategory = {};
  const seenIds = new Set();

  for (const { key } of CATEGORIES) {
    const raw = Array.isArray(FILES[key]) ? FILES[key] : [];
    if (!Array.isArray(FILES[key]) && __DEV__) {
      console.warn(`Questions: ${key}.json is not a list, skipping the whole file`);
    }

    questionsByCategory[key] = [];
    raw.forEach((q, i) => {
      const missing = REQUIRED_FIELDS.filter(
        (field) => !q || typeof q[field] !== 'string' || !q[field].trim()
      );
      if (missing.length > 0) {
        if (__DEV__) console.warn(`Questions: ${key}.json item ${i + 1} skipped, missing ${missing.join(', ')}`);
        return;
      }
      if (seenIds.has(q.id)) {
        if (__DEV__) console.warn(`Questions: duplicate id "${q.id}" in ${key}.json skipped`);
        return;
      }
      seenIds.add(q.id);
      questionsByCategory[key].push({ ...q, categoryKey: key });
    });
  }
  return questionsByCategory;
}

// Shuffle a list into random order (Fisher–Yates shuffle)
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Pick up to "count" random questions from the chosen categories,
// using only the chosen difficulties (easy / medium / hard).
export function pickQuestions(categories, count, difficulties = ['easy', 'medium', 'hard']) {
  const all = loadAll();
  const keys = categories.includes(MIXED) ? CATEGORIES.map((c) => c.key) : categories;
  const pool = keys
    .flatMap((key) => all[key] || [])
    .filter((q) => difficulties.includes(q.difficulty.toLowerCase()));
  return shuffle(pool).slice(0, count);
}
