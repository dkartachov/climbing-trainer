/**
 * Load suggestions from the last time an exercise was done. Kept simple and conservative, in the
 * spirit of Lattice's and Hörst's advice to progress hangboard load in small steps:
 * - Every planned set done last time: suggest the heaviest load used plus one step.
 * - Some sets missed: suggest the same load again.
 * Pure (no database), so it's easy to test and to change.
 */
import type { Exercise } from '@/data/types';

import type { Routine } from './generator/types';

/** Added weight (hangs, weighted pull-ups) or weight held (edge lifts, rows), in kg. */
export const LOAD_STEP_KG = { added: 2, weight: 2 } as const;

export type LoadKind = NonNullable<Exercise['load']>;

export type LastPerformance = {
  /** Loads of the sets that were done, in kg. */
  loads: number[];
  doneSets: number;
  plannedSets: number;
};

export function suggestLoad(exercise: Exercise, last: LastPerformance | undefined): number | undefined {
  if (!exercise.load || !last) return undefined;
  // A weight held of 0 kg was never entered; an added weight of 0 is bodyweight.
  const loads = exercise.load === 'weight' ? last.loads.filter((kg) => kg > 0) : last.loads;
  if (loads.length === 0) return undefined;
  const best = Math.max(...loads);
  const step = last.doneSets >= last.plannedSets ? LOAD_STEP_KG[exercise.load] : 0;
  return Math.round((best + step) * 2) / 2;
}

/** The routine with each loaded item's `targetLoad` set from `suggestions` (by exercise id). */
export function applyLoadSuggestions(routine: Routine, suggestions: Record<string, number | undefined>): Routine {
  return {
    ...routine,
    blocks: routine.blocks.map((block) => ({
      ...block,
      items: block.items.map((item) => {
        const target = suggestions[item.exerciseId];
        if (target === undefined) {
          const { targetLoad: _, ...rest } = item;
          return rest;
        }
        return { ...item, targetLoad: target };
      }),
    })),
  };
}

/** A load from text: null when empty (or 0 held), undefined when it isn't a number yet, like "-". */
export function parseLoad(text: string, kind: LoadKind): number | null | undefined {
  const cleaned = text.replace(/kg/i, '').replace(',', '.').replace('−', '-').trim();
  if (cleaned === '') return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || Math.abs(value) > 500) return undefined;
  if (kind === 'weight' && value < 0) return undefined;
  const rounded = Math.round(value * 10) / 10 || 0;
  return kind === 'weight' && rounded === 0 ? null : rounded;
}

/** One step up or down. A weight held stops at "not entered"; an added weight goes below 0 (assistance). */
export function stepLoad(current: number | null, delta: number, kind: LoadKind): number | null {
  const next = (current ?? 0) + delta;
  if (kind === 'weight' && next <= 0) return null;
  return next;
}

/** "+14 kg", "−5 kg" (assistance), "12 kg". */
export function formatLoad(kg: number, kind: Exercise['load']) {
  const value = Number.isInteger(kg) ? String(kg) : kg.toFixed(1);
  if (kind === 'added') return kg >= 0 ? `+${value} kg` : `−${value.slice(1)} kg`;
  return `${value} kg`;
}
