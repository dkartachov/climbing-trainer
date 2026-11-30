/**
 * Where a session stands, from its plan and the sets logged so far. Pure, for the checklist screen.
 * An item is finished once every one of its sets has a row (ticked done, or recorded as missed by
 * "Skip"); a timed item counts as one set.
 */
import { getExercise } from '@/data/exercises';
import type { SessionSet } from '@/db/sessions';

import type { Routine } from './generator/types';

export function setCount(routine: Routine, blockIndex: number, itemIndex: number) {
  const item = routine.blocks[blockIndex]?.items[itemIndex];
  const exercise = item && getExercise(item.exerciseId);
  if (!item || !exercise) return 0;
  return exercise.dose.kind === 'sets' ? item.amount : 1;
}

export function setsFor(sets: SessionSet[], blockIndex: number, itemIndex: number) {
  return sets.filter((s) => s.blockIndex === blockIndex && s.itemIndex === itemIndex);
}

export function isItemFinished(routine: Routine, sets: SessionSet[], blockIndex: number, itemIndex: number) {
  const logged = setsFor(sets, blockIndex, itemIndex);
  const count = setCount(routine, blockIndex, itemIndex);
  return Array.from({ length: count }, (_, s) => s).every((s) => logged.some((l) => l.setIndex === s));
}

/** Whether every set of the item was skipped (logged, none done). */
export function isItemSkipped(routine: Routine, sets: SessionSet[], blockIndex: number, itemIndex: number) {
  return isItemFinished(routine, sets, blockIndex, itemIndex) && setsFor(sets, blockIndex, itemIndex).every((s) => !s.done);
}

/** The first item not finished yet, or null when the whole routine is. */
export function currentItem(routine: Routine, sets: SessionSet[]): { blockIndex: number; itemIndex: number } | null {
  for (let b = 0; b < routine.blocks.length; b++) {
    for (let i = 0; i < routine.blocks[b].items.length; i++) {
      if (!isItemFinished(routine, sets, b, i)) return { blockIndex: b, itemIndex: i };
    }
  }
  return null;
}

/** How many blocks are fully finished, counting from the start. */
export function finishedBlocks(routine: Routine, sets: SessionSet[]) {
  let count = 0;
  for (let b = 0; b < routine.blocks.length; b++) {
    if (!routine.blocks[b].items.every((_, i) => isItemFinished(routine, sets, b, i))) break;
    count++;
  }
  return count;
}
