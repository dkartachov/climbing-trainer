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

export type LastPerformance = {
  /** Loads of the sets that were done, in kg. */
  loads: number[];
  doneSets: number;
  plannedSets: number;
};

export function suggestLoad(exercise: Exercise, last: LastPerformance | undefined): number | undefined {
  if (!exercise.load || !last || last.loads.length === 0) return undefined;
  const best = Math.max(...last.loads);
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

/** "+14 kg", "−5 kg" (assistance), "12 kg". */
export function formatLoad(kg: number, kind: Exercise['load']) {
  const value = Number.isInteger(kg) ? String(kg) : kg.toFixed(1);
  if (kind === 'added') return kg >= 0 ? `+${value} kg` : `−${value.slice(1)} kg`;
  return `${value} kg`;
}
