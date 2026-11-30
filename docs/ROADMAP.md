# Roadmap and progress

This file is the hand-off point between work sessions (people or agents). **Read it first, update it
last**: tick what you finished, note anything half-done under "In progress", and add decisions to the
log at the bottom so the next session doesn't re-litigate them.

Status keys: `[x]` done · `[~]` in progress / partial · `[ ]` not started.

## Native code (one dev build)

Every native module the roadmap needs is already installed and configured, so the first
`npm run build:dev` covers all milestones below and later work ships as JS (`npm start` / EAS
Update). **Don't add a library with native code without checking with the owner** — it means a new
dev build. Already in the build:

| Module | Used for | Used yet? |
| --- | --- | --- |
| expo-sqlite (+ kv-store) | All data, settings | Yes |
| expo-router, react-native-screens, safe-area-context | Navigation | Yes |
| react-native-gesture-handler, reanimated, worklets | Gestures, animation | Yes |
| expo-symbols | Material Symbols icons | Yes |
| expo-haptics | Taps when ticking sets | Yes |
| expo-keep-awake | Screen stays on during a session | Yes |
| expo-font, expo-splash-screen, expo-system-ui, expo-status-bar | Fonts, launch | Yes |
| expo-updates, expo-dev-client | OTA updates, dev build | Yes |
| @expo/ui | Native Compose controls if wanted | Not yet |
| expo-audio | Rest-timer beeps (future, optional) | Not yet |
| expo-notifications | Rest-timer / training reminders (future) | Not yet |
| expo-file-system, expo-sharing, expo-document-picker | Backup export / restore (M8) | Not yet |
| expo-application, expo-constants, expo-linking, expo-asset | Version info, links | As needed |

## Milestones

### M1 — Scaffold `[x]`
- [x] Expo SDK 58 project with the sub-tracker EAS setup (`eas.json`, app variants, scripts)
- [x] Name CruxWork, slug `cruxwork`, package `com.hogos.cruxwork` (+ `.dev`)
- [x] Lint / typecheck / jest, GitHub Actions test workflow
- [x] Theme (dark-first "chalk & granite", light variant), fonts, icon script
- [x] Tab shell: Train, Gyms, History, Profile
- [ ] **Owner:** run `eas init`, put the project ID in `app.json` (`extra.eas.projectId`, `updates.url`)
- [ ] **Owner:** first `npm run build:dev`

### M2 — Data layer and gyms `[x]`
- [x] SQLite schema + migrations (`src/db/schema.ts`), node:sqlite test helper
- [x] Gyms: list, create, edit name/equipment (with details), presets, delete, choose current gym
- [x] Equipment catalogue (`src/data/equipment.ts`)

### M3 — Exercise library and routine generator `[x]`
- [x] Grade systems and conversions (`src/data/grades.ts`)
- [x] Sources (`src/data/sources.ts`) and exercise library (`src/data/exercises.ts`)
- [x] Goal templates (`src/data/goals.ts`)
- [x] Generator: filter → blocks → fill → fit to time (`src/lib/generator/`), unit tests
- [x] Safety gating by experience, grade and injuries

### M4 — Start session and preview `[x]`
- [x] Start screen: gym, focus (defaults from profile goals + recent history), duration
- [x] Preview: time split, blocks, regenerate, swap an exercise, remove one, start

### M5 — Session checklist `[x]`
- [x] Draft/active/done session lifecycle in the DB; resume an unfinished session from Home
- [x] Checklist runner: tick sets, log load/reps, skip, next; elapsed vs planned time; keep-awake
- [x] Finish with RPE and notes

### M6 — History, profile, onboarding `[x]`
- [x] History list and session detail
- [x] Profile: grade scales, max grades, experience, body weight, ranked goals, areas to go easy on
- [x] First-launch onboarding (profile → first gym)
- [x] Theme preference (system / light / dark)

### M7 — Progression `[x]`
- [x] Load suggestions from the last logged session of each exercise (`src/lib/progression.ts`)
- [x] Home stats (sessions and time this week)
- [ ] Per-exercise history chart (nice to have)

### M8 — Polish and release `[ ]`
- [ ] Backup export / restore (JSON via expo-sharing / expo-document-picker)
- [x] Final name: CruxWork
- [ ] Check the name for Play Store, trademark and domain conflicts (before the first Play upload)
- [ ] Icon art, splash, Play Store assets
- [ ] Privacy policy page (local-only data) like sub-tracker's
- [ ] First preview build and internal track submission
- [ ] Optional: rest timer with sound (expo-audio) and notifications

## In progress

- **Not yet run on a device.** M1–M7 were written in one session without a dev build: lint,
  typecheck, unit tests (generator, grades, database, session progress) pass, the JS bundle builds
  (`expo export --platform android`) and `expo prebuild` produces a valid Android project, but no
  screen has been seen on a phone yet. First thing after the dev build: walk through onboarding →
  add gym → start session → preview (regenerate / swap / remove / ± sets) → checklist → finish →
  history, and fix layout issues. Then tick this off.
- No UI tests yet (`@testing-library/react-native` is installed). Worth adding for the gym editor
  and the checklist once the screens are confirmed on device.

Otherwise pick the next unchecked item above.

## Decision log

- 2026-11-30 — Android only. Local-only data (SQLite), no accounts or sync.
- 2026-11-30 — Session focus defaults from ranked profile goals (and what was trained recently); can be
  overridden per session.
- 2026-11-30 — Checklist routine instead of a guided interval timer for v1. expo-audio and
  expo-notifications are in the build anyway so a timer can ship later as JS.
- 2026-11-30 — Exercise prescriptions follow published sources (Lattice, López-Rivera, Hörst,
  Anderson, Hague & Hunter, peer-reviewed hangboard studies); every exercise cites its sources in
  `src/data/exercises.ts`.
- 2026-11-30 — All common grade scales: boulder V / Font; routes French, YDS, UIAA, Ewbank, British
  (adjectival + technical). Internally a single difficulty index per discipline.
- 2026-11-30 — Fonts (Space Grotesk, Inter) load at runtime from `@expo-google-fonts/*`, so font changes
  ship by OTA update.
- 2026-11-30 — Goal ranking uses up/down buttons instead of drag-to-reorder (accessible, no extra code);
  revisit if wanted.
- 2026-11-30 — Named CruxWork and renamed throughout (slug, scheme, package, database file) before
  `eas init`. Replaces the earlier plan to keep the placeholder until the Play submission.
- 2026-11-30 — Display name is "CruxWork"; identifiers stay lowercase `cruxwork`. Likely Play Store title:
  "CruxWork: Climbing Trainer".
