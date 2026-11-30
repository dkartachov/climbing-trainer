import type { GoalKey } from '@/data/types';

import { BlockColors } from './theme';

/** A color per focus, for dots in lists; matches the color of the focus's main block. */
export const GoalColors: Record<GoalKey, string> = {
  finger_strength: BlockColors.fingers,
  power: BlockColors.power,
  power_endurance: BlockColors.strength,
  endurance: BlockColors.core,
  technique: BlockColors.mobility,
  strength_prehab: BlockColors.antagonist,
};
