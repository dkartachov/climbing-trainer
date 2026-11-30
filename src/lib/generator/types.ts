import type { GymEquipment } from '@/data/equipment';
import type { BlockRole, BodyArea, GoalKey } from '@/data/types';

/** What the generator needs to know about the climber. */
export type TrainingProfile = {
  /** Hardest boulder in the last months, as a bouldering index (`grades.ts`), or null if unknown. */
  boulderIndex: number | null;
  /** Hardest route (redpoint), as a route index, or null if unknown. */
  routeIndex: number | null;
  boulderScale: string;
  routeScale: string;
  yearsClimbing: number;
  yearsTraining: number;
  bodyWeightKg: number | null;
  /** Ranked, most important first. */
  goals: GoalKey[];
  /** Areas to go easy on: exercises straining them moderately or more are left out. */
  avoid: BodyArea[];
};

export type GenerateInput = {
  goal: GoalKey;
  minutes: number;
  equipment: GymEquipment;
  profile: TrainingProfile;
  /** Exercise IDs of recent sessions, most recent first, to vary the routine. */
  recent: string[][];
  seed: number;
};

/**
 * One exercise in a routine. `amount` is sets for a `sets` dose and minutes for a `time` dose.
 * `grade` and `targetLoad` are worked out when the routine is made and kept with it, so the
 * session shows what was planned even if the profile changes later.
 */
export type RoutineItem = {
  exerciseId: string;
  amount: number;
  /** e.g. "V5–V6", in the user's scale. */
  grade?: string;
  /** Suggested load in kg (added weight or weight held), from previous sessions. */
  targetLoad?: number;
};

export type RoutineBlock = { role: BlockRole; items: RoutineItem[] };

export type Routine = {
  goal: GoalKey;
  /** The time asked for, in minutes. */
  minutes: number;
  seed: number;
  blocks: RoutineBlock[];
  /** Things the user should know, e.g. a block left out for lack of equipment. */
  notes: string[];
};
