# CruxWork

An Android app that builds climbing training sessions on the spot. You add the gyms you train at
(home, your local wall…) with the equipment each one has. When you start a session you pick the
gym, a focus and how long you have, and the app puts together a routine from a library of
exercises. The routine fits that equipment, your level and your goals, and you work through it as a
checklist.

- **Android only**, Expo SDK 58, Expo Router, SQLite. All data stays on the phone.
- Build and release setup (EAS profiles, app variants, scripts) is the same as sub-tracker's.
- **Progress and next steps: [`docs/ROADMAP.md`](docs/ROADMAP.md).** Read it before starting work,
  and update it when you finish.

## Getting started

```bash
npm install
npm start          # dev server for the development build (APP_VARIANT=development)
npm test           # jest: generator, grades, database (real SQL via node:sqlite)
npx expo lint
npx tsc --noEmit
```

### First-time setup (owner)

1. Done: the EAS project is linked in `app.json` (`extra.eas.projectId` and `updates.url`).
2. `npm run build:dev` builds the development client. **Every native module the roadmap needs is
   already installed** (see the table in `docs/ROADMAP.md`). This one build should cover all
   planned work, and later changes ship as JS through the dev server or `npm run update:dev`.
3. `npm run build:preview` / `build:prod` and `update:*` work as in sub-tracker.

The development variant installs alongside the normal app as "CruxWork (Dev)",
`com.hogos.cruxwork.dev`, with the `cruxwork-dev` scheme.

## How it works

### Data model (`src/db/schema.ts`)

| Table | What |
| --- | --- |
| `gyms` | Name and notes. |
| `gym_equipment` | `(gym_id, equipment_key, options)`: what a gym has. `options` is a JSON list of details (hangboard edges, which board). |
| `profile` | A single row: grade scales and max grades (labels, plus the exact index behind each), years climbing and training, body weight, ranked goals, areas to go easy on, `onboarded`. |
| `sessions` | `draft` (being previewed) → `active` → `done`. `plan` is the routine as JSON, frozen when it was made. The gym name is copied so history survives renames and deletes. |
| `session_sets` | One row per logged set: done or missed, load in kg, and when it was logged. A timed item is set 0; no row means to do. |

All writes go through `write` (`src/db/write.ts`), which runs them one at a time and refreshes the
live queries (`useDbQuery`) once they're committed. Changes to the profile and to a plan are functions
of the current value, so quick taps don't undo each other.

A session left open long after training stopped (`src/lib/session-time.ts`) ends at its last logged
set, not when it's finally finished.

Migrations are appended to `MIGRATIONS`; never edit one that has shipped. The current gym and the
theme preference are kept in the key-value store (`expo-sqlite/kv-store`).

### Content (`src/data/`)

- `equipment.ts`: the equipment catalogue, the gym presets and the detail options.
- `grades.ts`: every common scale. Boulders use V and Font; routes use French, YDS, UIAA, Ewbank
  and British adjectival and technical. Each discipline has one internal index, so a grade can be
  stored in any scale and targets come out in the user's scale.
- `goals.ts`: one session template per focus, a list of blocks with time shares and min/max
  minutes, in fatigue order (warm-up → max fingers or power → climbing → strength/antagonist →
  cool-down).
- `exercises.ts`: the library. Each exercise records its block role, how well it fits each goal,
  the equipment it needs (alternatives), experience gates, body-area strain, dose (sets or
  minutes), what to log (added weight or weight held), grade target and **sources**.
- `sources.ts`: references for the library: Lattice Training, López-Rivera & González-Badillo
  (2012, 2019), Medernach et al. (2015), Levernier & Laffaye (2019), Hörst, Anderson & Anderson,
  Hague & Hunter, MacLeod, and Hochholzer & Schöffl. Check a citation against the original before
  adding or changing one.

### Routine generator (`src/lib/generator/`)

The generator is pure and seeded, and is unit-tested in `generate.test.ts`:

1. Filter the library by the gym's equipment, the climber's experience, grade and areas to go easy
   on.
2. Split the time between the goal's blocks. Optional blocks that don't fit, or that have nothing
   available, are dropped.
3. Fill each block. Exercises marked `always` (the general warm-up) go in first. The rest are
   weighted random picks: the weight favours the goal and is penalised for exercises done in the
   last 3 sessions. Hard blocks (fingers, power, climbing, strength) only take exercises that
   really serve the goal. Each exercise is then sized one set or one minute at a time to fill its
   block.
4. Top up leftover time on the main blocks, adding exercises if every one is at its maximum. Finger
   and power blocks never grow past their template, and a block never gets two exercises that are
   maximal for the fingers, so some sessions run short; the preview says so.

`alternativesFor`, `swapItem`, `removeItem` and `adjustItem` back the preview screen. Load
suggestions (`src/lib/progression.ts`) come from the last time each loaded exercise was done:
+2 kg if every set was done, otherwise the same load. A weight that was never entered isn't logged.

### Screens (`src/app/`)

| Route | Screen |
| --- | --- |
| `(tabs)/index` | Train: current gym, Start session, resume an active session, weekly stats, recent sessions |
| `(tabs)/gyms`, `gym/[id]`, `gym-picker` | Gym list, editor (`id` = `new` to create), current gym picker |
| `session/new` → `session/preview` → `session/run` → `session/finish` | Pick focus and time → review, regenerate, swap, remove and resize items → checklist → RPE and notes |
| `session/swap` | Alternatives for one item |
| `(tabs)/history`, `history/[id]` | Finished sessions and their details |
| `(tabs)/profile` | Profile (saved as it changes), theme, about; in the dev app, tools to replay setup or erase all data |
| `onboarding` | First launch: profile, then the first gym |
| `exercise/[id]` | How to do an exercise, what it needs, its sources |

Design: a dark-first "chalk and granite" look, with stone greys, chalk-white text and a hold-orange
accent, and a light theme too. Titles are in Space Grotesk and body text in Inter, loaded at
runtime. Each block role has its own color (`BlockColors`). Mockups:
https://claude.ai/artifact/HeUr9n5yTmLGsyXjuR9oeA (private to the owner).

## Naming

CruxWork (that capitalization; identifiers are lowercase): the work you put in for the crux, the hardest move. The slug and scheme are `cruxwork`, the
Android package is `com.hogos.cruxwork`. The package is permanent after the first Play upload; the
display name can change. Not yet checked for Play Store, trademark or domain conflicts. The GitHub
repo is still `climbing-trainer`.

Likely Play Store title: "CruxWork: Climbing Trainer" (26 of 30 characters).
