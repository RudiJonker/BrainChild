// The game store: one shared place for the players and game choices.
// Every screen can read it with useGame(). The setup (players, categories,
// game length) is saved on the phone so it's remembered between launches.

import { createContext, useContext, useEffect, useState } from 'react';
import { loadJSON, saveJSON } from './storage';
import { CATEGORIES, MIXED } from '../questions/categories';

const SETUP_KEY = 'brainchild.setup.v1';

export const MAX_PLAYERS = 12;
export const MAX_NAME_LENGTH = 20;

export const GAME_LENGTHS = [
  { value: 'questions20', label: '20 questions' },
  { value: 'firstTo10', label: 'First to 10' },
];

const DEFAULT_SETUP = {
  players: [], // [{ id, name }]
  categories: [MIXED], // [MIXED] or a list of category keys
  gameLength: 'questions20',
};

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const [setup, setSetup] = useState(DEFAULT_SETUP);
  const [loaded, setLoaded] = useState(false);

  // Load the saved setup once, when the app starts
  useEffect(() => {
    loadJSON(SETUP_KEY, DEFAULT_SETUP).then((saved) => {
      setSetup({ ...DEFAULT_SETUP, ...saved });
      setLoaded(true);
    });
  }, []);

  // Save the setup whenever it changes (but not before it has loaded)
  useEffect(() => {
    if (loaded) saveJSON(SETUP_KEY, setup);
  }, [setup, loaded]);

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

  const value = { loaded, setup, addPlayer, removePlayer, toggleCategory, setGameLength };
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

// Use this in any screen to get the game store
export function useGame() {
  return useContext(GameContext);
}
