import type { BlockRole, GoalKey } from './types';

/**
 * One block of a goal's session template.
 * - `share`: its part of the session time, before clamping to `min`/`max` minutes.
 * - `items`: how many different exercises it can hold.
 * - `optional`: dropped when the session is too short for `min` minutes, or nothing fits the gym.
 *   A block that isn't optional is the session's main work: without it the goal isn't possible.
 */
export type Slot = {
  role: BlockRole;
  share: number;
  min: number;
  max?: number;
  items: number;
  optional?: boolean;
};

export type Goal = {
  key: GoalKey;
  label: string;
  /** Short description for the focus picker. */
  blurb: string;
  slots: readonly Slot[];
};

/**
 * Session templates. Blocks run in this order, which follows the usual fatigue order (Lattice,
 * Hörst): a thorough warm-up, maximal finger or power work while fresh, then climbing, then
 * strength and antagonist work, then a cool-down. Maximal finger and power blocks never share a
 * session, so campusing never follows max hangs.
 */
export const GOAL_TEMPLATES: Record<GoalKey, Goal> = {
  finger_strength: {
    key: 'finger_strength',
    label: 'Finger strength',
    blurb: 'Max hangs, limit boulders',
    slots: [
      { role: 'warmup', share: 0.22, min: 8, max: 20, items: 3 },
      { role: 'fingers', share: 0.25, min: 8, max: 25, items: 1 },
      { role: 'climbing', share: 0.3, min: 10, items: 1, optional: true },
      { role: 'antagonist', share: 0.15, min: 6, max: 20, items: 3, optional: true },
      { role: 'cooldown', share: 0.08, min: 3, max: 8, items: 1, optional: true },
    ],
  },
  power: {
    key: 'power',
    label: 'Power',
    blurb: 'Board, campus, dynos',
    slots: [
      { role: 'warmup', share: 0.22, min: 8, max: 20, items: 3 },
      { role: 'power', share: 0.35, min: 8, max: 40, items: 2 },
      { role: 'climbing', share: 0.2, min: 10, items: 1, optional: true },
      { role: 'core', share: 0.15, min: 5, max: 15, items: 2, optional: true },
      { role: 'cooldown', share: 0.08, min: 3, max: 8, items: 1, optional: true },
    ],
  },
  power_endurance: {
    key: 'power_endurance',
    label: 'Power endurance',
    blurb: '4×4s, circuits, repeaters',
    slots: [
      { role: 'warmup', share: 0.2, min: 8, max: 18, items: 3 },
      { role: 'climbing', share: 0.42, min: 10, max: 50, items: 2 },
      { role: 'fingers', share: 0.15, min: 8, max: 20, items: 1, optional: true },
      { role: 'core', share: 0.15, min: 5, max: 15, items: 2, optional: true },
      { role: 'cooldown', share: 0.08, min: 3, max: 8, items: 1, optional: true },
    ],
  },
  endurance: {
    key: 'endurance',
    label: 'Endurance',
    blurb: 'ARC, mileage, intervals',
    slots: [
      { role: 'warmup', share: 0.15, min: 6, max: 15, items: 2 },
      { role: 'climbing', share: 0.55, min: 12, max: 75, items: 2 },
      { role: 'fingers', share: 0.12, min: 8, max: 15, items: 1, optional: true },
      { role: 'mobility', share: 0.1, min: 4, max: 12, items: 2, optional: true },
      { role: 'cooldown', share: 0.08, min: 3, max: 8, items: 1, optional: true },
    ],
  },
  technique: {
    key: 'technique',
    label: 'Technique',
    blurb: 'Drills, footwork, reading',
    slots: [
      { role: 'warmup', share: 0.18, min: 6, max: 15, items: 2 },
      { role: 'climbing', share: 0.52, min: 12, max: 70, items: 3 },
      { role: 'mobility', share: 0.12, min: 4, max: 12, items: 2, optional: true },
      { role: 'core', share: 0.1, min: 5, max: 12, items: 1, optional: true },
      { role: 'cooldown', share: 0.08, min: 3, max: 8, items: 1, optional: true },
    ],
  },
  strength_prehab: {
    key: 'strength_prehab',
    label: 'Strength & prehab',
    blurb: 'Pulling, antagonists, core',
    slots: [
      { role: 'warmup', share: 0.15, min: 6, max: 12, items: 2 },
      { role: 'strength', share: 0.35, min: 8, max: 40, items: 3 },
      { role: 'antagonist', share: 0.25, min: 6, max: 30, items: 3 },
      { role: 'core', share: 0.15, min: 5, max: 20, items: 2, optional: true },
      { role: 'mobility', share: 0.1, min: 3, max: 12, items: 2, optional: true },
    ],
  },
};

export const GOAL_LIST = Object.values(GOAL_TEMPLATES);

/** Durations offered on the start screen, in minutes. */
export const DURATIONS = [20, 30, 45, 60, 90, 120] as const;
