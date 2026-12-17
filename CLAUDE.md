# Brain Child: project setup and context

## Project notes (decisions made during the build)

- Distribution: family-only, shared as a release `.apk` file. Not for the Play Store (revisit only if that ever changes).
- Project folder is `C:\Projects\brain-child` (no space). `create-expo-app` refuses names with spaces, and spaces in the path can break local Android (Gradle) builds. EAS cloud builds don't care either way.
- Expo SDK 58, Expo Router. Screens live in `app/` at the project root (not `src/app/`); everything else lives in `src/`.
- `AGENTS.md` is Expo's own general guidance from the template. Where it mentions TypeScript, `tsc` or `src/app/`, this brief wins: plain JavaScript only, screens in `app/`.
- Always install packages with `npx expo install <package>` so the versions match the SDK.
- Placeholder sounds come from `node scripts/make-sounds.js`. Replace the `.wav` files in `assets/sounds/` with real ones, keeping the same names.
- npm `overrides` pins `react-dom` to the same version as `react`; without it `npm install` fails on a web-only peer dependency.
- Shared state lives in `src/store/GameContext.js` (`useGame()`); saving helpers in `src/store/storage.js`. Category list in `src/questions/categories.js` (keys = JSON file names).
- Expo Go's floating developer-menu button sits over the top-right corner; it's not part of the app.
- Settings live in the same store (`settings`, `updateSettings`); defaults in `DEFAULT_SETTINGS`. Sound list in `src/audio/sounds.js`.
- Expo Go warned (Dec 2026) that its next store version will only support SDK 59. Until we upgrade the project, Expo Go auto-update should stay off on the test phone. EAS-built APKs are not affected.
- Difficulty filter (added at my request): `settings.difficulties` (easy/medium/hard, at least one stays on), applied in `pickQuestions`. The on/off switches go on the Settings screen.
- Never edit files with PowerShell `Get-Content`/`Set-Content`: it garbles UTF-8 characters such as "–" and "’". Use the editor tools or Node instead.
- Game rules added at my request: only one point per question (Undo frees it up); Skip buttons while reading and during the countdown jump straight to the answer.
- Settings screen edits a draft; Save stores it, leaving with unsaved changes asks to discard. `goBack()` in `src/navigation.js` falls back to the Players screen when there's no screen behind.
- Testing tip: open a screen directly with `adb shell am start -a android.intent.action.VIEW -d "exp://<PC-IP>:8081/--/settings"` (Expo Go's floating button covers the gear icon).
- "No point given" check: Next question / See results asks before moving on when nobody got a point.
- All popups use the app's own styled dialog (`src/components/Dialog.js`, `useDialog()`), not the plain Android `Alert`.
- No repeats: a question counts as asked once revealed; ids are saved under `brainchild.asked.v1`. When the chosen categories have too few new questions (20 for a normal game, 25 for "First to 10", which picks up to 50), those categories start over and the game shows a "Fresh start" notice. Settings shows the count and has "Reset asked questions".
- Logo and icons (my own artwork) live in `assets/brain-child/` (originals in `C:\Projects\brain-child files\BrainChild-Assets`). `app.json` uses them for the app icon, Android adaptive icon (with monochrome layer), splash screen (`expo-splash-screen` plugin) and favicon. `logo.png` sits above "Who's playing?". The launcher icon and splash only show in a real build, not in Expo Go.
- Build settings: `eas.json` has a `preview` profile that builds a release APK (`android.buildType: "apk"`, internal distribution). Versions are kept in `app.json` (`appVersionSource: "local"`): raise `android.versionCode` (and `version`) for every new APK, or phones won't install it over the old one.
- Questions: 8 categories × 160 = 1,280 (batch 2 added Dec 2026, ids 081–160, pasted straight into the main files). After any change, validate: fields, category name, duplicate ids, numbering gaps, repeated questions across files.
- EAS: project is `@rudij/brain-child` on my personal Expo account (`owner` in app.json; not the company account). Expo stores the Android signing key; keep using it, or phones won't accept updates. Build with `npx eas-cli@latest build --profile preview --platform android`.
- Build progress: all 7 steps done. First APK built 17 Dec 2026 (version 1.0.0, versionCode 1).

---

You are helping me build **Brain Child**, a party quiz game app for Android. I am not a programmer. I build apps with AI help, so please:

- Explain each step in plain language before you do it.
- Give complete file contents (not partial snippets) and say exactly which file path each one goes in.
- Ask me before installing anything unusual or making big structural changes.
- I am on **Windows** and use **PowerShell** in VS Code. Use **npm**.
- Use **plain JavaScript (.js files) only. No TypeScript**: I haven't used it. If a template creates TypeScript files or a `tsconfig.json`, convert or remove them.

---

## Step 1: Create the project

1. Create the project in **`C:\Projects\Brain Child`** using the latest Expo SDK with Expo Router (`npx create-expo-app@latest`), in **JavaScript** (use a blank JavaScript template, or convert the default one), then remove the default example screens.
2. App display name: **Brain Child**. Slug and package name: `brain-child` / `com.brainchild.app`.
3. Save this whole brief as **`CLAUDE.md`** in the project root so you have this context in future sessions.
4. Set up the folder structure below, install the packages listed, and make sure the app starts with `npx expo start` and runs in Expo Go on my Android phone.
5. Initialise a git repository with a sensible `.gitignore` and make a first commit.

Note: the folder name has a space in it. If that causes any tooling problem (for example with local Android builds), tell me and suggest a fix instead of working around it silently.

---

## What the app is

A quiz game for a group of friends or family playing in the same room (in my case, my kids in their 20s and their cousins at Christmas). **Only one person, the host, needs the app.** The host's phone reads out the questions, runs the timer and keeps score. The players just shout out answers.

- Fully **offline**: no backend, no login, no accounts, no internet needed.
- **Android first.** iOS can come later.
- Questions are general knowledge and pop culture that people born from 1995 onward would know, plus some South African questions. They live in local JSON files bundled with the app. I will add the real questions later; for now, create the files with about 10 sample questions so the app works.

---

## Screens and flow

### 1. Players (home screen)
- Header: small label "BRAIN CHILD" and the title "Who's playing?"
- Text input with an "Add" button to add player names. Show the list of players, each with a coloured initial circle and a remove (X) button. Minimum 2 players.
- **Categories**: selectable chips. "Mixed" (all categories) is selected by default; the others are Music, Film & TV, Sport, Science & Inventions, History & Events, Geography, South Africa and General Knowledge.
- **Game length**: "20 questions" (default) or "First to 10".
- A settings (gear) icon in the header opens the Settings screen.
- Big "Start game" button.
- Remember the last players, categories and game length between app launches.

### 2. Question and scoring (the main game screen)
Top: back button, "Question X of 20" (or the leader's score in "First to 10" mode), a category chip, and a progress bar.

The question card goes through these states:
1. **Hidden**: one big "Reveal question" button with a speaker icon. Nobody, including the host, has seen the question yet.
2. **Reading**: the question text appears and is **read aloud** with text-to-speech. Show "Reading question aloud…" and a small "Repeat" button that reads it again.
3. **Countdown**: starts **only after the reading has finished**. Show the seconds left (default 5, configurable) as a large number with a shrinking bar.
4. **Time's up**: play the chosen time's-up sound, show "Time's up!" and a "Show answer" button.
5. **Answered**: the answer appears in a highlighted box.

Below the card:
- "Who got it? Tap for +1" with an **Undo** button (undoes the last point given).
- A 2-column grid of player buttons showing each name, colour dot and score. Tapping a name adds 1 point and briefly highlights that player. Points can be given at any time after the question is revealed.
- Bottom: "Next question" (main button, active once time is up) and "End game".
- The game ends automatically after 20 questions, or when someone reaches 10 points in "First to 10" mode, and then goes to the leaderboard.
- Keep the screen awake during a game.

### 3. Leaderboard
- A crown icon, "Quiz champion", the winner's name in large text, and "X points from Y questions". Handle ties ("It's a tie!" with both names).
- A ranked list of all players with their score and a coloured bar relative to the top score.
- Buttons: "Rematch, same players" (new game with the same settings and scores reset) and "New game" (back to the Players screen).

### 4. Settings
- **Time's-up sound**: a list of 7 options. Tapping one plays it and selects it: Ding!, Ding-ding, Time's up chime, Game-show fanfare, Soft gong, Tock-tock, Classic buzzer. Default: Ding!
- **Ding pitch**: Low, Medium (default) or High. This applies to Ding! and Ding-ding.
- **Answer time**: 5 (default), 10 or 15 seconds.
- **Read questions aloud**: on/off (default on), plus a speech speed option (normal or slower).
- **Reset asked questions**: clears the history so old questions can come up again (with a confirmation).
- All settings are saved on the phone.

---

## Look and feel

Dark theme, matching the mockup I approved:

| Use | Colour |
|---|---|
| Background | `#14172B` |
| Cards and buttons | `#1E2240` |
| Borders and secondary buttons | `#2C3158` |
| Main text | `#F3F1EA` |
| Muted text | `#A3A6C2` |
| Accent (main buttons, highlights) | `#FFC845` (text on it: `#14172B`) |
| Category chip text | `#7FD1C7` |
| "Time's up" text | `#F49A7A` |

- Player colours, in order: `#FFC845`, `#7FD1C7`, `#F49A7A`, `#A9B8FF`, `#E3A6E8` (repeat if there are more players).
- Fonts: **Space Grotesk** (headings, numbers and big buttons) and **Inter** (everything else), via `@expo-google-fonts`.
- Rounded corners (12–20 px), large touch targets (at least 44 px), no emoji in the UI; use line icons (for example from `@expo/vector-icons`).
- Put the colours and font names in one theme file so they are easy to change.

---

## Packages

- `expo-router`: navigation
- `expo-speech`: text-to-speech (uses the phone's built-in voice, works offline)
- `expo-audio`: playing the time's-up sounds
- `@react-native-async-storage/async-storage`: saving players, settings and asked-question history
- `expo-keep-awake`: keeps the screen on during a game
- `@expo-google-fonts/space-grotesk` and `@expo-google-fonts/inter`
- `expo-haptics` (optional): a small vibration when a point is given

---

## Suggested folder structure

```
Brain Child/
  app/                      Expo Router screens
    index.js                Players screen
    game.js                 Question and scoring screen
    leaderboard.js          Leaderboard
    settings.js             Settings
    _layout.js
  src/
    theme.js                colours, fonts, spacing
    store/                  game state and saved settings
    questions/
      index.js              loads all category files and picks questions
    audio/
      sounds.js             maps sound names to files and plays them
      speech.js             text-to-speech helpers
    components/             shared UI pieces (buttons, chips, player tiles…)
  assets/
    questions/              one JSON file per category
      music.json
      film-tv.json
      sport.json
      science-inventions.json
      history-events.json
      geography.json
      south-africa.json
      general-knowledge.json
    sounds/                 time's-up sound files (placeholders for now)
  CLAUDE.md                 this brief
```

---

## Questions file format

One JSON file per category in `assets/questions/`. Each file is an array:

```json
[
  {
    "id": "music-001",
    "category": "Music",
    "difficulty": "easy",
    "question": "Which singer released the album \"21\", featuring the song \"Rolling in the Deep\"?",
    "answer": "Adele"
  }
]
```

- `id`: unique, made from the category prefix plus a number (`music-001`, `sa-014`…)
- `difficulty`: `easy`, `medium` or `hard` (not used for filtering yet, but keep it)
- Validate the files when they load. Skip (and log in development) any entry with missing fields or a duplicate id, instead of crashing.

**Picking questions:**
- Use only the selected categories (Mixed = all), and pick at random.
- **No repeats:** store the ids of asked questions on the phone and skip them in future games. When a category runs out, reset its history automatically and tell the host with a small notice.

Create each category file now with 1–2 sample questions so everything works end to end. I will replace them with the full question sets later.

---

## Sounds

Put placeholder sound files in `assets/sounds/` with these names, so I can swap in the real ones later without code changes:

```
ding-low.wav, ding-medium.wav, ding-high.wav,
dingding-low.wav, dingding-medium.wav, dingding-high.wav,
chime.wav, fanfare.wav, gong.wav, tocktock.wav, buzzer.wav
```

If you can't create audio files, write a small script (Node) that generates simple placeholder tones for these names, or tell me and I'll provide the files.

---

## Building and sharing

Set up **EAS Build** (`eas.json`) with a `preview` profile that produces an installable **APK** (`android.buildType: "apk"`), so I can send the app to friends to install directly. Walk me through the EAS login and first build when we get there; don't run it without asking me.

---

## How we'll work

- Build it in this order, checking with me after each step:
  1. Project setup and theme
  2. Players screen
  3. Question flow (states, timer, speech, sounds)
  4. Scoring and leaderboard
  5. Settings
  6. Question loading and no-repeat logic
  7. EAS build
- After each step, tell me how to test it on my phone.
- Keep the code simple and well commented. This is a fun family app, not an enterprise project.
