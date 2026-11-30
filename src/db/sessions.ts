import type { SQLiteDatabase } from 'expo-sqlite';

import { getExercise } from '@/data/exercises';
import { GOALS, type GoalKey } from '@/data/types';
import type { Routine } from '@/lib/generator/types';
import { suggestLoad, type LastPerformance } from '@/lib/progression';

export type SessionStatus = 'draft' | 'active' | 'done';

export type Session = {
  id: number;
  gymId: number | null;
  gymName: string;
  goal: GoalKey;
  plannedMinutes: number;
  status: SessionStatus;
  plan: Routine;
  createdAt: string;
  startedAt: string | null;
  endedAt: string | null;
  rpe: number | null;
  notes: string;
};

export type SessionSet = {
  blockIndex: number;
  itemIndex: number;
  setIndex: number;
  exerciseId: string;
  done: boolean;
  loadKg: number | null;
};

type SessionRow = {
  id: number;
  gym_id: number | null;
  gym_name: string;
  goal: string;
  planned_minutes: number;
  status: SessionStatus;
  plan: string;
  created_at: string;
  started_at: string | null;
  ended_at: string | null;
  rpe: number | null;
  notes: string;
};

function toSession(row: SessionRow): Session {
  const goal = GOALS.find((g) => g === row.goal) ?? 'technique';
  let plan: Routine;
  try {
    plan = JSON.parse(row.plan);
  } catch {
    plan = { goal, minutes: row.planned_minutes, seed: 0, blocks: [], notes: [] };
  }
  return {
    id: row.id,
    gymId: row.gym_id,
    gymName: row.gym_name,
    goal,
    plannedMinutes: row.planned_minutes,
    status: row.status,
    plan,
    createdAt: row.created_at,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    rpe: row.rpe,
    notes: row.notes,
  };
}

/** A new draft to preview. Any older draft is thrown away: only one routine is previewed at a time. */
export async function createDraft(
  db: SQLiteDatabase,
  draft: { gymId: number; gymName: string; plan: Routine }
): Promise<number> {
  let id = 0;
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync("DELETE FROM sessions WHERE status = 'draft'");
    const result = await txn.runAsync(
      `INSERT INTO sessions (gym_id, gym_name, goal, planned_minutes, status, plan, created_at)
       VALUES (?, ?, ?, ?, 'draft', ?, ?)`,
      draft.gymId,
      draft.gymName,
      draft.plan.goal,
      draft.plan.minutes,
      JSON.stringify(draft.plan),
      new Date().toISOString()
    );
    id = result.lastInsertRowId;
  });
  return id;
}

export async function updatePlan(db: SQLiteDatabase, id: number, plan: Routine) {
  await db.runAsync('UPDATE sessions SET plan = ? WHERE id = ?', JSON.stringify(plan), id);
}

export async function getSession(db: SQLiteDatabase, id: number): Promise<Session | null> {
  const row = await db.getFirstAsync<SessionRow>('SELECT * FROM sessions WHERE id = ?', id);
  return row ? toSession(row) : null;
}

/** The session in progress, if one was started and not finished (e.g. the app was closed). */
export async function getActiveSession(db: SQLiteDatabase): Promise<Session | null> {
  const row = await db.getFirstAsync<SessionRow>(
    "SELECT * FROM sessions WHERE status = 'active' ORDER BY started_at DESC LIMIT 1"
  );
  return row ? toSession(row) : null;
}

/** Starts a draft. Any other active session is finished as it stands, so there's only ever one. */
export async function startSession(db: SQLiteDatabase, id: number) {
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync("UPDATE sessions SET status = 'done', ended_at = ? WHERE status = 'active'", now);
    await txn.runAsync("UPDATE sessions SET status = 'active', started_at = ? WHERE id = ?", now, id);
  });
}

export async function getSets(db: SQLiteDatabase, sessionId: number): Promise<SessionSet[]> {
  const rows = await db.getAllAsync<{
    block_index: number;
    item_index: number;
    set_index: number;
    exercise_id: string;
    done: number;
    load_kg: number | null;
  }>('SELECT * FROM session_sets WHERE session_id = ? ORDER BY block_index, item_index, set_index', sessionId);
  return rows.map((r) => ({
    blockIndex: r.block_index,
    itemIndex: r.item_index,
    setIndex: r.set_index,
    exerciseId: r.exercise_id,
    done: r.done === 1,
    loadKg: r.load_kg,
  }));
}

export async function saveSet(db: SQLiteDatabase, sessionId: number, set: SessionSet) {
  await db.runAsync(
    `INSERT INTO session_sets (session_id, block_index, item_index, set_index, exercise_id, done, load_kg)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (session_id, block_index, item_index, set_index)
     DO UPDATE SET exercise_id = excluded.exercise_id, done = excluded.done, load_kg = excluded.load_kg`,
    sessionId,
    set.blockIndex,
    set.itemIndex,
    set.setIndex,
    set.exerciseId,
    set.done ? 1 : 0,
    set.loadKg
  );
}

export async function finishSession(db: SQLiteDatabase, id: number, rpe: number | null, notes: string) {
  await db.runAsync(
    "UPDATE sessions SET status = 'done', ended_at = COALESCE(ended_at, ?), rpe = ?, notes = ? WHERE id = ?",
    new Date().toISOString(),
    rpe,
    notes,
    id
  );
}

export async function deleteSession(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM sessions WHERE id = ?', id);
}

export async function listDoneSessions(db: SQLiteDatabase, limit = 200): Promise<Session[]> {
  const rows = await db.getAllAsync<SessionRow>(
    "SELECT * FROM sessions WHERE status = 'done' ORDER BY started_at DESC LIMIT ?",
    limit
  );
  return rows.map(toSession);
}

/** Exercise ids actually done in each of the last `count` finished sessions, most recent first. */
export async function recentExerciseIds(db: SQLiteDatabase, count = 3): Promise<string[][]> {
  const sessions = await db.getAllAsync<{ id: number }>(
    "SELECT id FROM sessions WHERE status = 'done' ORDER BY started_at DESC LIMIT ?",
    count
  );
  const result: string[][] = [];
  for (const { id } of sessions) {
    const rows = await db.getAllAsync<{ exercise_id: string }>(
      'SELECT DISTINCT exercise_id FROM session_sets WHERE session_id = ? AND done = 1',
      id
    );
    result.push(rows.map((r) => r.exercise_id));
  }
  return result;
}

export async function lastGoal(db: SQLiteDatabase): Promise<GoalKey | null> {
  const row = await db.getFirstAsync<{ goal: string }>(
    "SELECT goal FROM sessions WHERE status = 'done' ORDER BY started_at DESC LIMIT 1"
  );
  return GOALS.find((g) => g === row?.goal) ?? null;
}

/** How an exercise went the last time it was done with a load: the input to `suggestLoad`. */
export async function lastPerformance(db: SQLiteDatabase, exerciseId: string): Promise<LastPerformance | undefined> {
  const latest = await db.getFirstAsync<{ session_id: number; plan: string; block_index: number; item_index: number }>(
    `SELECT s.id AS session_id, s.plan, ss.block_index, ss.item_index
     FROM session_sets ss JOIN sessions s ON s.id = ss.session_id
     WHERE ss.exercise_id = ? AND ss.done = 1 AND ss.load_kg IS NOT NULL AND s.status = 'done'
     ORDER BY s.started_at DESC LIMIT 1`,
    exerciseId
  );
  if (!latest) return undefined;
  const sets = await db.getAllAsync<{ done: number; load_kg: number | null }>(
    'SELECT done, load_kg FROM session_sets WHERE session_id = ? AND block_index = ? AND item_index = ?',
    latest.session_id,
    latest.block_index,
    latest.item_index
  );
  let plannedSets = sets.length;
  try {
    const plan: Routine = JSON.parse(latest.plan);
    plannedSets = plan.blocks[latest.block_index]?.items[latest.item_index]?.amount ?? plannedSets;
  } catch {
    // Keep the number of logged sets.
  }
  const done = sets.filter((s) => s.done === 1);
  return {
    loads: done.flatMap((s) => (s.load_kg === null ? [] : [s.load_kg])),
    doneSets: done.length,
    plannedSets,
  };
}

/** Load suggestions for every loaded exercise in a routine, by exercise id. */
export async function loadSuggestions(db: SQLiteDatabase, routine: Routine): Promise<Record<string, number | undefined>> {
  const result: Record<string, number | undefined> = {};
  for (const item of routine.blocks.flatMap((b) => b.items)) {
    const exercise = getExercise(item.exerciseId);
    if (!exercise?.load) continue;
    result[item.exerciseId] = suggestLoad(exercise, await lastPerformance(db, item.exerciseId));
  }
  return result;
}

/** Finished sessions and minutes trained since `since` (an ISO timestamp). */
export async function statsSince(db: SQLiteDatabase, since: string): Promise<{ sessions: number; minutes: number }> {
  const row = await db.getFirstAsync<{ sessions: number; seconds: number | null }>(
    `SELECT COUNT(*) AS sessions,
       SUM(MAX(0, (julianday(ended_at) - julianday(started_at)) * 86400)) AS seconds
     FROM sessions WHERE status = 'done' AND started_at >= ? AND ended_at IS NOT NULL`,
    since
  );
  return { sessions: row?.sessions ?? 0, minutes: Math.round((row?.seconds ?? 0) / 60) };
}
