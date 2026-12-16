// Reading questions aloud with the phone's built-in voice (works offline).

import * as Speech from 'expo-speech';

// Every new reading gets a number. Callbacks from an older reading
// (for example after "Repeat" was tapped) are ignored.
let currentReading = 0;

// Read text aloud, then call onDone once when it has finished.
export function speakQuestion(text, { slower = false, onDone } = {}) {
  const reading = ++currentReading;
  let finished = false;
  let safetyTimer = null;

  function finish() {
    if (finished || reading !== currentReading) return;
    finished = true;
    clearTimeout(safetyTimer);
    if (onDone) onDone();
  }

  const rate = slower ? 0.8 : 1.0;

  // Stop anything still being read, then start reading this text.
  Speech.stop()
    .catch(() => {})
    .finally(() => {
      if (reading !== currentReading) return; // a newer reading has started already
      Speech.speak(text, { rate, onDone: finish, onError: finish });

      // Safety net: if the phone never reports that it's done, carry on anyway
      // after a generous estimate of how long the reading takes.
      const words = text.split(/\s+/).length;
      const estimateMs = ((words * 450) / rate) + 4000;
      safetyTimer = setTimeout(finish, estimateMs);
    });
}

// Stop reading straight away (and ignore any "done" from the stopped reading)
export function stopSpeaking() {
  currentReading++;
  Speech.stop().catch(() => {});
}
