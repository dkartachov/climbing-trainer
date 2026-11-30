import type { SQLiteDatabase } from 'expo-sqlite';

import { gradeIndex, gradeLabel, getScale, type Discipline } from '@/data/grades';
import { BODY_AREAS, GOALS, type BodyArea, type GoalKey } from '@/data/types';
import type { TrainingProfile } from '@/lib/generator/types';

export type Profile = {
  boulderScale: string;
  routeScale: string;
  /** Grade labels in the chosen scales, or null if not climbed / not known. */
  boulderGrade: string | null;
  routeGrade: string | null;
  yearsClimbing: number;
  yearsTraining: number;
  bodyWeightKg: number | null;
  goals: GoalKey[];
  avoid: BodyArea[];
  onboarded: boolean;
};

export const DEFAULT_PROFILE: Profile = {
  boulderScale: 'v',
  routeScale: 'french',
  boulderGrade: null,
  routeGrade: null,
  yearsClimbing: 0,
  yearsTraining: 0,
  bodyWeightKg: null,
  goals: ['finger_strength', 'power_endurance', 'technique'],
  avoid: [],
  onboarded: false,
};

type ProfileRow = {
  boulder_scale: string;
  route_scale: string;
  boulder_grade: string | null;
  route_grade: string | null;
  years_climbing: number;
  years_training: number;
  body_weight_kg: number | null;
  goals: string;
  avoid: string;
  onboarded: number;
};

function parseList<T extends string>(json: string, allowed: readonly T[]): T[] {
  try {
    const value = JSON.parse(json);
    if (!Array.isArray(value)) return [];
    return value.filter((v): v is T => allowed.includes(v));
  } catch {
    return [];
  }
}

export async function getProfile(db: SQLiteDatabase): Promise<Profile> {
  const row = await db.getFirstAsync<ProfileRow>('SELECT * FROM profile WHERE id = 1');
  if (!row) return DEFAULT_PROFILE;
  return {
    boulderScale: getScale('boulder', row.boulder_scale).key,
    routeScale: getScale('route', row.route_scale).key,
    boulderGrade: row.boulder_grade,
    routeGrade: row.route_grade,
    yearsClimbing: row.years_climbing,
    yearsTraining: row.years_training,
    bodyWeightKg: row.body_weight_kg,
    goals: parseList(row.goals, GOALS),
    avoid: parseList(row.avoid, BODY_AREAS),
    onboarded: row.onboarded === 1,
  };
}

export async function saveProfile(db: SQLiteDatabase, profile: Profile) {
  await db.runAsync(
    `INSERT INTO profile (id, boulder_scale, route_scale, boulder_grade, route_grade, years_climbing,
       years_training, body_weight_kg, goals, avoid, onboarded)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       boulder_scale = excluded.boulder_scale, route_scale = excluded.route_scale,
       boulder_grade = excluded.boulder_grade, route_grade = excluded.route_grade,
       years_climbing = excluded.years_climbing, years_training = excluded.years_training,
       body_weight_kg = excluded.body_weight_kg, goals = excluded.goals, avoid = excluded.avoid,
       onboarded = excluded.onboarded`,
    profile.boulderScale,
    profile.routeScale,
    profile.boulderGrade,
    profile.routeGrade,
    profile.yearsClimbing,
    profile.yearsTraining,
    profile.bodyWeightKg,
    JSON.stringify(profile.goals),
    JSON.stringify(profile.avoid),
    profile.onboarded ? 1 : 0
  );
}

/** The same grade in another scale (nearest label), for when the user switches scales. */
export function convertGrade(discipline: Discipline, label: string | null, from: string, to: string): string | null {
  if (label === null) return null;
  const index = gradeIndex(discipline, from, label);
  return index === null ? null : gradeLabel(discipline, to, index);
}

export function toTrainingProfile(profile: Profile): TrainingProfile {
  return {
    boulderIndex: profile.boulderGrade ? gradeIndex('boulder', profile.boulderScale, profile.boulderGrade) : null,
    routeIndex: profile.routeGrade ? gradeIndex('route', profile.routeScale, profile.routeGrade) : null,
    boulderScale: profile.boulderScale,
    routeScale: profile.routeScale,
    yearsClimbing: profile.yearsClimbing,
    yearsTraining: profile.yearsTraining,
    bodyWeightKg: profile.bodyWeightKg,
    goals: profile.goals,
    avoid: profile.avoid,
  };
}
