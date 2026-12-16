// The game store: one shared place for the players, game choices, settings
// and the game in progress. Every screen can read it with useGame().
// The setup and the settings are saved on the phone; the game in progress is not.

import { createContext, useContext, useEffect, useState } from 'react';
import { loadJSON, saveJSON } from './storage';
import { CATEGORIES, MIXED } from '../questions/categories';
import { pickQuestions } from '../questions';

const SETUP_KEY = 'brainchild.setup.v1';
const SETTINGS_KEY = 'brainchild.settings.v1';

export const MAX_PLAYERS = 12;
export const MAX_NAME_LENGTH = 20;
export const QUESTIONS_PER_GAME = 20;
export const POINTS_TO_WIN = 10;
const MAX_QUESTIONS_FIRST_TO = 200; // "First to 10" just keeps going until someone wins

export const GAME_LENGTHS = [
  { value: 'questions20', label: `${QUESTIONS_PER_GAME} questions` },
  { value: 'firstTo10', label: `First to ${POINTS_TO_WIN}` },
];

const DEFAULT_SETUP = {
  players: [], // [{ id, name }]
  categories: [MIXED], // [MIXED] or a list of category keys
  gameLength: 'questions20',
};

export const DEFAULT_SETTINGS = {
  sound: 'ding', // see SOUND_OPTIONS in src/audio/sounds.js
  dingPitch: 'medium', // low, medium or high
  answerTime: 5, // seconds
  readAloud: true,
  speechRate: 'normal', // normal or slower
  difficulties: ['easy', 'medium', 'hard'], // which difficulties to include (at least one)
};

export const DIFFICULTIES = [
  { key: 'easy', label: 'Easy' },
  { key: 'medium', label: 'Medium' },
  { key: 'hard', label: 'Hard' },
];

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const [setup, setSetup] = useState(DEFAULT_SETUP);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [game, setGame] = useState(null); // the game in progress (null = no game)

  // Load the saved setup and settings once, when the app starts
  useEffect(() => {
    Promise.all([loadJSON(SETUP_KEY, DEFAULT_SETUP), loadJSON(SETTINGS_KEY, DEFAULT_SETTINGS)]).then(
      ([savedSetup, savedSettings]) => {
        setSetup({ ...DEFAULT_SETUP, ...savedSetup });
        setSettings({ ...DEFAULT_SETTINGS, ...savedSettings });
        setLoaded(true);
      }
    );
  }, []);

  // Save whenever something changes (but not before loading has finished)
  useEffect(() => {
    if (loaded) saveJSON(SETUP_KEY, setup);
  }, [setup, loaded]);
  useEffect(() => {
    if (loaded) saveJSON(SETTINGS_KEY, settings);
  }, [settings, loaded]);

  // ---------- Players and game choices ----------

  // Add a player. Returns a short message if the name can't be added, otherwise null.
  function addPlayer(rawName) {
    const name = rawName.trim().replace(/\s+/g, ' ');
    if (!name) return 'Type a name first.';
    if (setup.players.length >= MAX_PLAYERS) return `That's the maximum of ${MAX_PLAYERS} players.`;
    const taken = setup.players.find((p) => p.name.toLowerCase() === name.toLowerCase());
    if (taken) return `${taken.name} is already playing.`;

    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setSetup((s) => ({ ...s, players: [...s.players, { id, name }] }));
    return null;
  }

  function removePlayer(id) {
    setSetup((s) => ({ ...s, players: s.players.filter((p) => p.id !== id) }));
  }

  // Tapping "Mixed" selects everything. Tapping a category turns it on or off.
  // If nothing (or everything) ends up selected, we go back to "Mixed".
  function toggleCategory(key) {
    setSetup((s) => {
      if (key === MIXED) return { ...s, categories: [MIXED] };
      let cats = s.categories.filter((c) => c !== MIXED);
      cats = cats.includes(key) ? cats.filter((c) => c !== key) : [...cats, key];
      if (cats.length === 0 || cats.length === CATEGORIES.length) cats = [MIXED];
      return { ...s, categories: cats };
    });
  }

  function setGameLength(value) {
    setSetup((s) => ({ ...s, gameLength: value }));
  }

  // ---------- Settings ----------

  // Change one or more settings, e.g. updateSettings({ answerTime: 10 })
  function updateSettings(changes) {
    setSettings((s) => ({ ...s, ...changes }));
  }

  // Turn a difficulty on or off. The last one that's on can't be turned off.
  function toggleDifficulty(key) {
    setSettings((s) => {
      const on = s.difficulties.includes(key);
      if (on && s.difficulties.length === 1) return s;
      const difficulties = on
        ? s.difficulties.filter((d) => d !== key)
        : DIFFICULTIES.map((d) => d.key).filter((d) => d === key || s.difficulties.includes(d));
      return { ...s, difficulties };
    });
  }

  // ---------- The game ----------

  // Start a new game with the current players and choices (scores start at 0).
  // Returns false if there are no questions for the chosen categories and difficulties.
  function startGame() {
    const firstTo = setup.gameLength === 'firstTo10';
    const questions = pickQuestions(
      setup.categories,
      firstTo ? MAX_QUESTIONS_FIRST_TO : QUESTIONS_PER_GAME,
      settings.difficulties
    );
    if (questions.length === 0) return false;

    setGame({
      mode: setup.gameLength,
      players: setup.players, // a copy of who is playing this game
      questions,
      index: 0, // which question we're on (0 = the first)
      scores: Object.fromEntries(setup.players.map((p) => [p.id, 0])),
      pointLog: [], // points in the order given: [{ playerId, questionIndex }] (for Undo)
      askedIds: [], // ids of the questions that were revealed
    });
    return true;
  }

  // Move to the next question. Returns false if there are no more questions.
  function nextQuestion() {
    if (!game || game.index + 1 >= game.questions.length) return false;
    setGame((g) => ({ ...g, index: g.index + 1 }));
    return true;
  }

  // Remember that a question was shown (for the "from X questions" count)
  function markRevealed(questionId) {
    setGame((g) => (g.askedIds.includes(questionId) ? g : { ...g, askedIds: [...g.askedIds, questionId] }));
  }

  // Give a player 1 point. Only one point can be given per question.
  function givePoint(playerId) {
    setGame((g) => {
      const alreadyGiven = g.pointLog.some((p) => p.questionIndex === g.index);
      if (alreadyGiven) return g;
      return {
        ...g,
        scores: { ...g.scores, [playerId]: (g.scores[playerId] || 0) + 1 },
        pointLog: [...g.pointLog, { playerId, questionIndex: g.index }],
      };
    });
  }

  // Take back the last point that was given (so it can go to someone else)
  function undoPoint() {
    setGame((g) => {
      if (g.pointLog.length === 0) return g;
      const { playerId } = g.pointLog[g.pointLog.length - 1];
      return {
        ...g,
        scores: { ...g.scores, [playerId]: Math.max(0, g.scores[playerId] - 1) },
        pointLog: g.pointLog.slice(0, -1),
      };
    });
  }

  const value = {
    loaded,
    setup,
    addPlayer,
    removePlayer,
    toggleCategory,
    setGameLength,
    settings,
    updateSettings,
    toggleDifficulty,
    game,
    startGame,
    nextQuestion,
    markRevealed,
    givePoint,
    undoPoint,
  };
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

// Use this in any screen to get the game store
export function useGame() {
  return useContext(GameContext);
}
