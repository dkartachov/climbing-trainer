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
