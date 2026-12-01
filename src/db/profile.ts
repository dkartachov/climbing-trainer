import type { SQLiteDatabase } from 'expo-sqlite';

import { gradeIndex, gradeLabel, getScale, type Discipline } from '@/data/grades';
import { BODY_AREAS, GOALS, type BodyArea, type GoalKey } from '@/data/types';
import type { TrainingProfile } from '@/lib/generator/types';

import { write } from './write';

export type Profile = {
  boulderScale: string;
  routeScale: string;
  /** Grade labels in the chosen scales, or null if not climbed / not known. */
  boulderGrade: string | null;
  routeGrade: string | null;
  /** The exact difficulty behind each label, kept when switching to a scale with fewer grades. */
  boulderIndex: number | null;
  routeIndex: number | null;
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
  boulderIndex: null,
  routeIndex: null,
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
  boulder_index: number | null;
  route_index: number | null;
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
    boulderIndex: row.boulder_index,
    routeIndex: row.route_index,
    yearsClimbing: row.years_climbing,
    yearsTraining: row.years_training,
    bodyWeightKg: row.body_weight_kg,
    goals: parseList(row.goals, GOALS),
    avoid: parseList(row.avoid, BODY_AREAS),
    onboarded: row.onboarded === 1,
  };
}

/** Changes the profile as it is when the write runs, so quick changes never undo each other. */
export async function updateProfile(db: SQLiteDatabase, change: (profile: Profile) => Profile) {
  await write(['profile'], async () => writeProfile(db, change(await getProfile(db))));
}

export async function saveProfile(db: SQLiteDatabase, profile: Profile) {
  await updateProfile(db, () => profile);
}

async function writeProfile(db: SQLiteDatabase, profile: Profile) {
  await db.runAsync(
    `INSERT INTO profile (id, boulder_scale, route_scale, boulder_grade, route_grade, boulder_index, route_index,
       years_climbing,
       years_training, body_weight_kg, goals, avoid, onboarded)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       boulder_scale = excluded.boulder_scale, route_scale = excluded.route_scale,
       boulder_grade = excluded.boulder_grade, route_grade = excluded.route_grade,
       boulder_index = excluded.boulder_index, route_index = excluded.route_index,
       years_climbing = excluded.years_climbing, years_training = excluded.years_training,
       body_weight_kg = excluded.body_weight_kg, goals = excluded.goals, avoid = excluded.avoid,
       onboarded = excluded.onboarded`,
    profile.boulderScale,
    profile.routeScale,
    profile.boulderGrade,
    profile.routeGrade,
    profile.boulderIndex,
    profile.routeIndex,
    profile.yearsClimbing,
    profile.yearsTraining,
    profile.bodyWeightKg,
    JSON.stringify(profile.goals),
    JSON.stringify(profile.avoid),
    profile.onboarded ? 1 : 0
  );
}

/** The exact difficulty of the profile's grade, or null when it has none. */
export function profileIndex(profile: Profile, discipline: Discipline): number | null {
  const [scale, label, index] =
    discipline === 'boulder'
      ? [profile.boulderScale, profile.boulderGrade, profile.boulderIndex]
      : [profile.routeScale, profile.routeGrade, profile.routeIndex];
  if (label === null) return null;
  // The stored index counts only while it still reads as the label (older profiles have none).
  if (index !== null && gradeLabel(discipline, scale, index) === label) return index;
  return gradeIndex(discipline, scale, label);
}

/** Sets a grade by its label in the current scale. */
export function withGrade(profile: Profile, discipline: Discipline, label: string | null): Profile {
  const scale = discipline === 'boulder' ? profile.boulderScale : profile.routeScale;
  const index = label === null ? null : gradeIndex(discipline, scale, label);
  // A label of another scale (the scale was just switched) is ignored.
  if (label !== null && index === null) return profile;
  return discipline === 'boulder'
    ? { ...profile, boulderGrade: label, boulderIndex: index }
    : { ...profile, routeGrade: label, routeIndex: index };
}

/** Switches scale, showing the same difficulty as the new scale's nearest grade. */
export function withScale(profile: Profile, discipline: Discipline, scale: string): Profile {
  const index = profileIndex(profile, discipline);
  const label = index === null ? null : gradeLabel(discipline, scale, index);
  return discipline === 'boulder'
    ? { ...profile, boulderScale: scale, boulderGrade: label, boulderIndex: index }
    : { ...profile, routeScale: scale, routeGrade: label, routeIndex: index };
}

export function toTrainingProfile(profile: Profile): TrainingProfile {
  return {
    boulderIndex: profileIndex(profile, 'boulder'),
    routeIndex: profileIndex(profile, 'route'),
    boulderScale: profile.boulderScale,
    routeScale: profile.routeScale,
    yearsClimbing: profile.yearsClimbing,
    yearsTraining: profile.yearsTraining,
    bodyWeightKg: profile.bodyWeightKg,
    goals: profile.goals,
    avoid: profile.avoid,
  };
}
