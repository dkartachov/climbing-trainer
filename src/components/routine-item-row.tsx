import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { getExercise } from '@/data/exercises';
import { amountRange, describeDose } from '@/lib/generator/dose';
import type { RoutineItem } from '@/lib/generator/types';
import { formatLoad } from '@/lib/progression';
import { useTheme } from '@/hooks/use-theme';

import { Icon } from './icon';
import { IconButton } from './icon-button';
import { PressableScale } from './pressable-scale';
import { Stepper } from './stepper';
import { Text } from './text';

type RoutineItemRowProps = {
  item: RoutineItem;
  /** Editing controls, on the preview screen. */
  onSwap?: () => void;
  onRemove?: () => void;
  onAdjust?: (delta: number) => void;
  divider?: boolean;
};

/** One exercise of a routine: name (opens its details), dose, grade and load targets. */
export function RoutineItemRow({ item, onSwap, onRemove, onAdjust, divider = false }: RoutineItemRowProps) {
  const theme = useTheme();
  const exercise = getExercise(item.exerciseId);
  if (!exercise) return null;
  const [min, max] = amountRange(exercise.dose);
  const unit = exercise.dose.kind === 'sets' ? (item.amount === 1 ? 'set' : 'sets') : 'min';

  return (
    <View style={[styles.row, divider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border }]}>
      <PressableScale
        accessibilityRole="button"
        accessibilityHint="Shows how to do it"
        onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: exercise.id } })}
        pressedScale={0.99}
        style={styles.main}>
        <View style={styles.titleRow}>
          <Text variant="bodyStrong" style={styles.flex}>
            {exercise.name}
          </Text>
          <Icon name="info" size={18} color="textFaint" />
        </View>
        <Text variant="small" color="textSecondary">
          {describeDose(exercise.dose, item.amount)}
          {item.grade ? ` · ${item.grade}` : ''}
        </Text>
        {item.targetLoad !== undefined && (
          <View style={[styles.load, { backgroundColor: theme.infoSoft }]}>
            <Icon name="trending_up" size={14} color="info" />
            <Text variant="caption" color="info" style={styles.loadText}>
              Try {formatLoad(item.targetLoad, exercise.load)}
            </Text>
          </View>
        )}
      </PressableScale>
      {(onAdjust || onSwap || onRemove) && (
        <View style={styles.actions}>
          {onAdjust && (
            <Stepper
              label={exercise.dose.kind === 'sets' ? 'Sets' : 'Minutes'}
              display={`${item.amount} ${unit}`}
              onDecrement={() => onAdjust(-1)}
              onIncrement={() => onAdjust(1)}
              canDecrement={item.amount > min}
              canIncrement={item.amount < max}
            />
          )}
          <View style={styles.flex} />
          {onSwap && <IconButton icon="swap_horiz" label={`Swap ${exercise.name}`} onPress={onSwap} />}
          {onRemove && <IconButton icon="delete" label={`Remove ${exercise.name}`} onPress={onRemove} />}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: Spacing.md, gap: Spacing.sm },
  main: { gap: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  flex: { flex: 1 },
  load: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginTop: 4 },
  loadText: { fontWeight: 600 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
});
