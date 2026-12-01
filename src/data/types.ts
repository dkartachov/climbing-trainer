import type { EquipmentKey } from './equipment';
import type { Discipline } from './grades';
import type { SourceKey } from './sources';

/** The kinds of block a routine is made of, in the order they usually come. */
export const BLOCK_ROLES = [
  'warmup',
  'fingers',
  'power',
  'climbing',
  'strength',
  'antagonist',
  'core',
  'mobility',
  'cooldown',
] as const;
export type BlockRole = (typeof BLOCK_ROLES)[number];

export const BLOCK_ROLE_LABELS: Record<BlockRole, string> = {
  warmup: 'Warm-up',
  fingers: 'Fingers',
  power: 'Power',
  climbing: 'Climbing',
  strength: 'Strength',
  antagonist: 'Antagonist',
  core: 'Core',
  mobility: 'Mobility',
  cooldown: 'Cool-down',
};

/** Session focuses. Stored in the database (profile goals, sessions), so never rename one. */
export const GOALS = [
  'finger_strength',
  'power',
  'power_endurance',
  'endurance',
  'technique',
  'strength_prehab',
] as const;
export type GoalKey = (typeof GOALS)[number];

/** Areas a user can ask the app to go easy on. Stored in the database, so never rename one. */
export const BODY_AREAS = ['fingers', 'wrist', 'elbow', 'shoulder', 'lower_back', 'knee'] as const;
export type BodyArea = (typeof BODY_AREAS)[number];

export const BODY_AREA_LABELS: Record<BodyArea, string> = {
  fingers: 'Fingers / pulleys',
  wrist: 'Wrist',
  elbow: 'Elbow',
  shoulder: 'Shoulder',
  lower_back: 'Lower back',
  knee: 'Knee',
};

/** How hard an exercise loads a body area. */
export type Strain = 'low' | 'moderate' | 'high';

/**
 * How much of an exercise to do.
 * - `sets`: a number of sets in a range, each taking `setSeconds` plus `restSeconds` between sets.
 *   `unit` says what one set is ("10 s hang", "5 reps", "problem").
 * - `time`: a number of minutes in a range, for continuous work like ARC or a warm-up.
 */
export type Dose =
  | { kind: 'sets'; unit: string; sets: readonly [number, number]; setSeconds: number; restSeconds: number }
  | { kind: 'time'; minutes: readonly [number, number] };

export type Exercise = {
  /** Stored in session logs, so never change one: add a new exercise instead. */
  id: string;
  name: string;
  role: BlockRole;
  /** How well it serves each focus, 0 to 1. Missing goals count as a small base weight. */
  goals: Partial<Record<GoalKey, number>>;
  /**
   * Equipment alternatives: the exercise is possible when the gym has every piece of at least one
   * alternative. An empty list means no equipment is needed.
   */
  equipment: readonly (readonly EquipmentKey[])[];
  /** Minimum experience, so beginners aren't given max hangs or campusing. */
  requires?: { yearsClimbing?: number; yearsTraining?: number; boulderIndex?: number };
  /** Above this boulder index the exercise is too easy to be worth a slot (e.g. assisted hangs). */
  maxBoulderIndex?: number;
  strain: Partial<Record<BodyArea, Strain>>;
  /** 1 easy to 3 maximal; harder work comes earlier in a block. */
  intensity: 1 | 2 | 3;
  dose: Dose;
  /** What to log per set besides done/skipped: added weight (hangs, pull-ups) or a weight held. */
  load?: 'added' | 'weight';
  /** Grade to aim for, relative to the user's max in that discipline (in index steps). */
  grade?: { discipline: Discipline; offset: readonly [number, number] };
  /** For exercises with a boulder `grade` that also work on ropes: the target there, in route index steps. */
  routeOffset?: readonly [number, number];
  /** Always included when its block is in the routine (e.g. the general warm-up). */
  always?: boolean;
  /** Position within its block when it matters (warm-up: general before climbing). Lower first. */
  order?: number;
  instructions: string;
  sources: readonly SourceKey[];
};
