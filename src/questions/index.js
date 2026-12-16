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

// Pick random questions for a game.
//   categories:   the chosen category keys (or [MIXED] for all)
//   count:        how many questions we'd like
//   minCount:     if fewer NEW questions than this are left, start categories over
//   difficulties: which levels to use (easy / medium / hard)
//   askedIds:     ids of questions asked in earlier games (these are skipped)
// Returns { questions, resetCategories }. "resetCategories" lists the categories
// that had to start over, so their history can be cleared and the host told.
export function pickQuestions({
  categories,
  count,
  minCount = count,
  difficulties = ['easy', 'medium', 'hard'],
  askedIds = [],
}) {
  const all = loadAll();
  const asked = new Set(askedIds);
  const keys = categories.includes(MIXED) ? CATEGORIES.map((c) => c.key) : categories;

  // The questions in each category that match the chosen difficulties
  const eligible = {};
  for (const key of keys) {
    eligible[key] = (all[key] || []).filter((q) => difficulties.includes(q.difficulty.toLowerCase()));
  }

  // First choice: questions that haven't been asked before
  const fresh = keys.flatMap((key) => eligible[key].filter((q) => !asked.has(q.id)));
  let questions = shuffle(fresh).slice(0, count);
  let resetCategories = [];

  // Not enough new ones left: start over the categories that have asked questions,
  // and top up with those (new questions still come first).
  if (questions.length < minCount) {
    resetCategories = keys.filter((key) => eligible[key].some((q) => asked.has(q.id)));
    const repeats = resetCategories.flatMap((key) => eligible[key].filter((q) => asked.has(q.id)));
    questions = [...questions, ...shuffle(repeats).slice(0, count - questions.length)];
  }

  return { questions, resetCategories };
}

// All question ids in the given categories (used to clear their history)
export function questionIdsIn(keys) {
  const all = loadAll();
  return new Set(keys.flatMap((key) => (all[key] || []).map((q) => q.id)));
}

// How many questions the app has in total
export function totalQuestionCount() {
  const all = loadAll();
  return Object.values(all).reduce((sum, list) => sum + list.length, 0);
}
