// Generates simple placeholder "time's up" sounds as .wav files.
// Run it from the project folder with:   node scripts/make-sounds.js
// It (re)writes the files in assets/sounds/. To use real sounds instead,
// just replace the .wav files with your own, keeping the same names.

const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 22050;
const OUT_DIR = path.join(__dirname, '..', 'assets', 'sounds');

// Make an empty sound of a given length (in seconds)
function silence(seconds) {
  return new Float32Array(Math.round(seconds * SAMPLE_RATE));
}

// Add a bell-like note: a sine tone plus a soft overtone, fading out
function addBell(buf, startSec, freq, lengthSec, volume = 0.6) {
  const start = Math.round(startSec * SAMPLE_RATE);
  const len = Math.round(lengthSec * SAMPLE_RATE);
  for (let i = 0; i < len && start + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const fade = Math.exp(-t * (4 / lengthSec)); // fade out over the note
    const attack = Math.min(1, t / 0.005); // tiny fade-in to avoid a click
    const tone =
      Math.sin(2 * Math.PI * freq * t) + 0.3 * Math.sin(2 * Math.PI * freq * 2.76 * t);
    buf[start + i] += volume * attack * fade * tone;
  }
}

// Add a plain note with a short fade at each end (for fanfare and chime)
function addNote(buf, startSec, freq, lengthSec, volume = 0.5) {
  const start = Math.round(startSec * SAMPLE_RATE);
  const len = Math.round(lengthSec * SAMPLE_RATE);
  for (let i = 0; i < len && start + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.01, (lengthSec - t) / 0.08);
    const tone =
      Math.sin(2 * Math.PI * freq * t) +
      0.4 * Math.sin(2 * Math.PI * freq * 2 * t) +
      0.2 * Math.sin(2 * Math.PI * freq * 3 * t);
    buf[start + i] += volume * Math.max(0, env) * tone * 0.6;
  }
}

// Add a short wooden "tock"
function addTock(buf, startSec, freq) {
  const start = Math.round(startSec * SAMPLE_RATE);
  const len = Math.round(0.12 * SAMPLE_RATE);
  for (let i = 0; i < len && start + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const fade = Math.exp(-t * 45);
    buf[start + i] +=
      0.8 * fade * (Math.sin(2 * Math.PI * freq * t) + 0.5 * Math.sin(2 * Math.PI * freq * 1.5 * t));
  }
}

// Add a harsh buzzer (a square-ish wave)
function addBuzz(buf, startSec, freq, lengthSec) {
  const start = Math.round(startSec * SAMPLE_RATE);
  const len = Math.round(lengthSec * SAMPLE_RATE);
  for (let i = 0; i < len && start + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.01, (lengthSec - t) / 0.03);
    const square = Math.sign(Math.sin(2 * Math.PI * freq * t));
    buf[start + i] += 0.35 * Math.max(0, env) * square;
  }
}

// Turn the sound into a 16-bit mono .wav file
function saveWav(name, buf) {
  // Scale down if anything is too loud
  let peak = 0;
  for (const s of buf) peak = Math.max(peak, Math.abs(s));
  const scale = peak > 0.95 ? 0.95 / peak : 1;

  const dataSize = buf.length * 2;
  const out = Buffer.alloc(44 + dataSize);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + dataSize, 4);
  out.write('WAVE', 8);
  out.write('fmt ', 12);
  out.writeUInt32LE(16, 16); // header size
  out.writeUInt16LE(1, 20); // PCM
  out.writeUInt16LE(1, 22); // mono
  out.writeUInt32LE(SAMPLE_RATE, 24);
  out.writeUInt32LE(SAMPLE_RATE * 2, 28); // bytes per second
  out.writeUInt16LE(2, 32); // bytes per sample
  out.writeUInt16LE(16, 34); // bits per sample
  out.write('data', 36);
  out.writeUInt32LE(dataSize, 40);
  buf.forEach((s, i) => {
    out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s * scale)) * 32767), 44 + i * 2);
  });

  fs.writeFileSync(path.join(OUT_DIR, name), out);
  console.log('Made', name);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

// Ding pitches: Low, Medium, High
const pitches = { low: 660, medium: 880, high: 1175 };

for (const [level, freq] of Object.entries(pitches)) {
  // Ding! One clean bell
  let b = silence(1.6);
  addBell(b, 0, freq, 1.5);
  saveWav(`ding-${level}.wav`, b);

  // Ding-ding: two quick bells
  b = silence(1.8);
  addBell(b, 0, freq, 1.0);
  addBell(b, 0.25, freq, 1.5);
  saveWav(`dingding-${level}.wav`, b);
}

// Time's up chime: three falling notes
let b = silence(1.6);
[784, 659, 523].forEach((f, i) => addBell(b, i * 0.3, f, 1.0, 0.5));
saveWav('chime.wav', b);

// Game-show fanfare: four rising notes, the last one held
b = silence(1.6);
[523, 659, 784].forEach((f, i) => addNote(b, i * 0.15, f, 0.14));
addNote(b, 0.45, 1047, 0.9);
saveWav('fanfare.wav', b);

// Soft gong: deep and calm, slow fade
b = silence(3.0);
addBell(b, 0, 110, 2.9, 0.5);
addBell(b, 0, 165, 2.5, 0.25);
addBell(b, 0, 220, 2.0, 0.15);
saveWav('gong.wav', b);

// Tock-tock: two wooden knocks
b = silence(0.6);
addTock(b, 0, 900);
addTock(b, 0.25, 760);
saveWav('tocktock.wav', b);

// Classic buzzer: the loud one
b = silence(0.9);
addBuzz(b, 0, 140, 0.85);
addBuzz(b, 0, 147, 0.85);
saveWav('buzzer.wav', b);
