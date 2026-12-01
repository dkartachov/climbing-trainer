import { getExercise } from '@/data/exercises';

import { doseSeconds } from './generator/dose';
import type { Routine, RoutineBlock } from './generator/types';

export function blockSeconds(block: RoutineBlock) {
  return block.items.reduce((sum, item) => {
    const exercise = getExercise(item.exerciseId);
    return sum + (exercise ? doseSeconds(exercise.dose, item.amount) : 0);
  }, 0);
}

export function blockSplit(routine: Routine) {
  return routine.blocks.map((block) => ({ role: block.role, seconds: blockSeconds(block) }));
}

/** Says when a routine is clearly shorter or longer than the time asked for, or null when it's close. */
export function lengthNote(routine: Routine): string | null {
  const actual = Math.round(routine.blocks.reduce((sum, block) => sum + blockSeconds(block), 0) / 60);
  const tolerance = Math.max(3, routine.minutes * 0.1);
  if (routine.blocks.length === 0) return null;
  if (actual < routine.minutes - tolerance) {
    return `About ${actual} of the ${routine.minutes} min you asked for. Sets and hard exercises are kept within safe amounts rather than filling the time.`;
  }
  if (actual > routine.minutes + tolerance) {
    return `About ${actual} min, longer than the ${routine.minutes} min you asked for. Remove sets or an exercise to shorten it.`;
  }
  return null;
}
