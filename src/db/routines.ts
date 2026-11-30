import type { SQLiteDatabase } from 'expo-sqlite';

import type { GoalKey } from '@/data/types';
import { generateRoutine } from '@/lib/generator/generate';
import type { Routine } from '@/lib/generator/types';
import { applyLoadSuggestions } from '@/lib/progression';

import type { Gym } from './gyms';
import { getProfile, toTrainingProfile } from './profile';
import { loadSuggestions, recentExerciseIds } from './sessions';

/** A routine for a gym, goal and time, varied by recent sessions and with load suggestions. */
export async function buildRoutine(
  db: SQLiteDatabase,
  options: { gym: Gym; goal: GoalKey; minutes: number; seed: number }
): Promise<Routine> {
  const profile = toTrainingProfile(await getProfile(db));
  const routine = generateRoutine({
    goal: options.goal,
    minutes: options.minutes,
    equipment: options.gym.equipment,
    profile,
    recent: await recentExerciseIds(db),
    seed: options.seed,
  });
  return withLoadSuggestions(db, routine);
}

export async function withLoadSuggestions(db: SQLiteDatabase, routine: Routine) {
  return applyLoadSuggestions(routine, await loadSuggestions(db, routine));
}
