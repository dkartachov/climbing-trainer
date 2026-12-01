This is an Expo/React Native app for Android only. Prioritize mobile-first patterns, performance and
Android behavior.

## Start here

1. Read `docs/ROADMAP.md`: milestones, what's done, what's half-done, and the decision log.
2. Read `README.md`: data model, generator, screens.
3. When you stop, update `docs/ROADMAP.md`: tick finished items, describe anything half-done under
   "In progress", and log decisions. That file is how the next session (person or agent) picks up.

## One dev build: don't add native code casually

Every native module on the roadmap is already in the development build (the table is in
`docs/ROADMAP.md`). **Adding a library with native code, or changing native config in `app.json`,
means the owner has to make a new dev build.** Prefer JS-only solutions and the modules already
installed. If native code is truly needed, ask first and record it in the roadmap.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. Before writing code that touches an Expo, EAS or
React Native API:

1. Read the major version of `expo` in `package.json` (SDK 58).
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v58.0.0/`.
3. For anything else, fetch https://docs.expo.dev/llms.txt and follow its links; never answer from memory.

## Commands

```bash
npx expo install <package>  # ALWAYS use instead of npm install for Expo/RN packages
npm start                   # dev server for the development build
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npm test                    # jest
npx expo-doctor             # dependency and config checks (needs network)
```

Run lint, typecheck and tests before declaring any task done.

## Rules the code relies on

- Routes live in `src/app/` (Expo Router); everything else lives outside it.
- The routine generator (`src/lib/generator/`) and progression (`src/lib/progression.ts`) stay
  pure (no database, no React) and tested. Put new training logic there or next to it, with tests.
- Exercise content lives in `src/data/exercises.ts`. Every exercise cites its sources (`sources.ts`).
  Keep doses within what those sources recommend. Exercise IDs, goal keys, equipment keys, body
  areas and grade labels are stored in the database: never rename one, add a new one instead.
- Safety gates (`requires`, `maxBoulderIndex`, `strain` with the profile's "go easy on" areas) are
  tested; keep the beginner and injury tests passing.
- Schema changes go in a new entry at the end of `MIGRATIONS` in `src/db/schema.ts`. Never edit a
  migration that has shipped.
- Every database write goes through `write` (`src/db/write.ts`) and names the tables it changes: it
  queues writes and refreshes the screens after the commit. A write outside it leaves screens stale.
- Wrap saves started by a tap in `attempt` (`src/lib/attempt.ts`), so a failure is shown.
- Don't call `new Date()` in a render (React Compiler caches it): use `useToday`.
- Database tests run against real SQL through `src/test-utils/sqlite.ts` (Node's `node:sqlite`).
- Import `ScrollView`/`FlatList` from `@/components/scroll-view`, not `react-native` (lint enforces it).
- Use the app's own components (`Text`, `Button`, `Card`, `Chip`, `Screen`…) and theme tokens from
  `src/constants/theme.ts`; no hard-coded colors in screens.

## Building with EAS

Run EAS CLI as `npx eas-cli@latest <command>`. The npm scripts (`build:dev`, `build:preview`,
`build:prod`, `update:*`) use the same profiles as sub-tracker. The owner runs `eas init` and the
builds; don't run builds or submissions yourself unless asked.

## Rules

- `ios/` and `android/` are generated (Continuous Native Generation). Never create or edit them by
  hand; configure native behavior in `app.json` and config plugins.
