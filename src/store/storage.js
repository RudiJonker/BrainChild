// Small helpers for saving and loading data on the phone.
// Everything is stored as JSON text using AsyncStorage.

import AsyncStorage from '@react-native-async-storage/async-storage';

// Load a saved value. If nothing is saved yet (or it can't be read), return the fallback.
export async function loadJSON(key, fallback) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.warn(`Could not load "${key}"`, error);
    return fallback;
  }
}

// Save a value. Errors are logged but never crash the app.
export async function saveJSON(key, value) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Could not save "${key}"`, error);
  }
}
