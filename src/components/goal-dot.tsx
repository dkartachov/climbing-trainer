import { View } from 'react-native';

import { GoalColors } from '@/constants/goal-colors';
import type { GoalKey } from '@/data/types';

export function GoalDot({ goal, size = 10 }: { goal: GoalKey; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: GoalColors[goal] }} />;
}
