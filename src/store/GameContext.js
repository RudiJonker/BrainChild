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
};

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

  // ---------- The game ----------

  // Start a new game with the current players and choices.
  // Returns false if there are no questions for the chosen categories.
  function startGame() {
    const firstTo = setup.gameLength === 'firstTo10';
    const questions = pickQuestions(
      setup.categories,
      firstTo ? MAX_QUESTIONS_FIRST_TO : QUESTIONS_PER_GAME
    );
    if (questions.length === 0) return false;

    setGame({
      mode: setup.gameLength,
      players: setup.players, // a copy of who is playing this game
      questions,
      index: 0, // which question we're on (0 = the first)
    });
    return true;
  }

  // Move to the next question. Returns false if there are no more questions.
  function nextQuestion() {
    if (!game || game.index + 1 >= game.questions.length) return false;
    setGame((g) => ({ ...g, index: g.index + 1 }));
    return true;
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
    game,
    startGame,
    nextQuestion,
  };
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

// Use this in any screen to get the game store
export function useGame() {
  return useContext(GameContext);
}
