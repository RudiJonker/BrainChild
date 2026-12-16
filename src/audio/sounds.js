// Time's-up sounds: the list of options, and a function to play one.
// To change a sound, replace its .wav file in assets/sounds/ (keep the same name).

import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

// The 7 sounds shown in Settings. "hasPitch" means it comes in low/medium/high.
export const SOUND_OPTIONS = [
  { key: 'ding', label: 'Ding!', description: 'One clean bell', hasPitch: true },
  { key: 'dingding', label: 'Ding-ding', description: 'Two quick bells', hasPitch: true },
  { key: 'chime', label: "Time's up chime", description: 'Three falling notes' },
  { key: 'fanfare', label: 'Game-show fanfare', description: 'Four rising notes' },
  { key: 'gong', label: 'Soft gong', description: 'Deep and calm' },
  { key: 'tocktock', label: 'Tock-tock', description: 'Wooden knocks' },
  { key: 'buzzer', label: 'Classic buzzer', description: 'The loud one' },
];

export const PITCHES = [
  { key: 'low', label: 'Low' },
  { key: 'medium', label: 'Medium' },
  { key: 'high', label: 'High' },
];

// Every sound file in the app. (require() needs the exact path written out.)
const FILES = {
  'ding-low': require('../../assets/sounds/ding-low.wav'),
  'ding-medium': require('../../assets/sounds/ding-medium.wav'),
  'ding-high': require('../../assets/sounds/ding-high.wav'),
  'dingding-low': require('../../assets/sounds/dingding-low.wav'),
  'dingding-medium': require('../../assets/sounds/dingding-medium.wav'),
  'dingding-high': require('../../assets/sounds/dingding-high.wav'),
  chime: require('../../assets/sounds/chime.wav'),
  fanfare: require('../../assets/sounds/fanfare.wav'),
  gong: require('../../assets/sounds/gong.wav'),
  tocktock: require('../../assets/sounds/tocktock.wav'),
  buzzer: require('../../assets/sounds/buzzer.wav'),
};

// Work out which file to use, e.g. ("ding", "high") -> "ding-high"
function fileKey(sound, pitch) {
  const option = SOUND_OPTIONS.find((s) => s.key === sound) || SOUND_OPTIONS[0];
  return option.hasPitch ? `${option.key}-${pitch || 'medium'}` : option.key;
}

// One player per sound file, created the first time it's needed and then reused.
const players = {};
let audioModeReady = false;

function getPlayer(key) {
  if (!audioModeReady) {
    // Play even when the phone is on silent
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    audioModeReady = true;
  }
  if (!players[key]) players[key] = createAudioPlayer(FILES[key]);
  return players[key];
}

// Load a sound in advance so it plays instantly later (call at the start of a game)
export function preloadSound(sound, pitch) {
  try {
    getPlayer(fileKey(sound, pitch));
  } catch (error) {
    console.warn('Could not load sound', error);
  }
}

// Play a sound from the beginning
export function playSound(sound, pitch) {
  try {
    const player = getPlayer(fileKey(sound, pitch));
    player.seekTo(0).catch(() => {});
    player.play();
  } catch (error) {
    console.warn('Could not play sound', error);
  }
}
