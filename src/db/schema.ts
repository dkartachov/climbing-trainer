import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'cruxwork.db';

/**
 * Each entry migrates the schema from version `index` to `index + 1`.
 * Append new migrations; never edit ones that have already shipped.
 */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE gyms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  -- What each gym has. \`options\` is a JSON array of the equipment's detail options (edge sizes,
  -- which board), empty when it has none. Keys are from src/data/equipment.ts.
  CREATE TABLE gym_equipment (
    gym_id INTEGER NOT NULL REFERENCES gyms (id) ON DELETE CASCADE,
    equipment_key TEXT NOT NULL,
    options TEXT NOT NULL DEFAULT '[]',
    PRIMARY KEY (gym_id, equipment_key)
  );

  -- The climber, a single row. Grades are labels in the chosen scale (src/data/grades.ts); goals and
  -- areas to go easy on are JSON arrays of keys from src/data/types.ts, goals ranked.
  CREATE TABLE profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    boulder_scale TEXT NOT NULL DEFAULT 'v',
    route_scale TEXT NOT NULL DEFAULT 'french',
    boulder_grade TEXT,
    route_grade TEXT,
    years_climbing REAL NOT NULL DEFAULT 0 CHECK (years_climbing >= 0),
    years_training REAL NOT NULL DEFAULT 0 CHECK (years_training >= 0),
    body_weight_kg REAL CHECK (body_weight_kg IS NULL OR body_weight_kg > 0),
    goals TEXT NOT NULL DEFAULT '[]',
    avoid TEXT NOT NULL DEFAULT '[]',
    onboarded INTEGER NOT NULL DEFAULT 0
  );

  -- A session goes draft (being previewed) → active → done. \`plan\` is the routine as JSON
  -- (src/lib/generator/types.ts), kept as planned even if the library or profile changes later.
  -- The gym's name is copied so history still reads right after the gym is renamed or deleted.
  CREATE TABLE sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gym_id INTEGER REFERENCES gyms (id) ON DELETE SET NULL,
    gym_name TEXT NOT NULL,
    goal TEXT NOT NULL,
    planned_minutes INTEGER NOT NULL CHECK (planned_minutes > 0),
    status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'done')),
    plan TEXT NOT NULL,
    created_at TEXT NOT NULL,
    started_at TEXT,
    ended_at TEXT,
    rpe INTEGER CHECK (rpe IS NULL OR rpe BETWEEN 1 AND 10),
    notes TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX sessions_status ON sessions (status, created_at);

  -- One row per set (or per timed item, set 0) that has been ticked or given a load.
  CREATE TABLE session_sets (
    session_id INTEGER NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
    block_index INTEGER NOT NULL,
    item_index INTEGER NOT NULL,
    set_index INTEGER NOT NULL,
    exercise_id TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)),
    load_kg REAL,
    PRIMARY KEY (session_id, block_index, item_index, set_index)
  );
  CREATE INDEX session_sets_exercise ON session_sets (exercise_id);
  `,
  // When each set was logged, so a forgotten session can end at its last one. And the difficulty
  // index behind each grade label, so switching scales back and forth doesn't change the grade.
  `
  ALTER TABLE session_sets ADD COLUMN logged_at TEXT;
  ALTER TABLE profile ADD COLUMN boulder_index REAL;
  ALTER TABLE profile ADD COLUMN route_index REAL;
  `,
];

/** The `user_version` of a fully migrated database. */
export const SCHEMA_VERSION = MIGRATIONS.length;

export async function migrateDbIfNeeded(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;

  while (version < MIGRATIONS.length) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version]);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
    version++;
  }
}
