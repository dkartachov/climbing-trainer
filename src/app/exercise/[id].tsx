import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BlockHeader } from '@/components/block-header';
import { Card } from '@/components/card';
import { Screen } from '@/components/screen';
import { Section } from '@/components/section';
import { Text } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { getEquipment } from '@/data/equipment';
import { getExercise } from '@/data/exercises';
import { SOURCES } from '@/data/sources';
import { BODY_AREA_LABELS, type BodyArea } from '@/data/types';
import { describeDose } from '@/lib/generator/dose';

/** How to do an exercise, what it needs and where the prescription comes from. */
export default function ExerciseScreen() {
  const exercise = getExercise(useLocalSearchParams<{ id: string }>().id);
  if (!exercise) {
    return (
      <Screen>
        <Text color="textSecondary">Unknown exercise.</Text>
      </Screen>
    );
  }
  const [min, max] = exercise.dose.kind === 'sets' ? exercise.dose.sets : exercise.dose.minutes;
  const equipment = exercise.equipment.map((option) => option.map((k) => getEquipment(k)?.label ?? k).join(' + '));
  const strained = (Object.entries(exercise.strain) as [BodyArea, string][]).filter(([, s]) => s !== 'low');

  return (
    <Screen>
      <View style={styles.header}>
        <BlockHeader role={exercise.role} />
        <Text variant="title">{exercise.name}</Text>
        <Text variant="smallStrong" color="tint">
          {exercise.dose.kind === 'sets'
            ? `${min === max ? min : `${min}–${max}`} × ${exercise.dose.unit}`
            : `${min}–${max} min`}
          {exercise.dose.kind === 'sets' ? ` · ${describeDose(exercise.dose, 2).split(' · ')[1] ?? ''}` : ''}
        </Text>
      </View>
      <Text>{exercise.instructions}</Text>
      <Section title="Needs">
        <Text variant="small" color="textSecondary">
          {equipment.length === 0 ? 'No equipment' : equipment.join(', or ')}
        </Text>
      </Section>
      {strained.length > 0 && (
        <Section title="Loads">
          <Text variant="small" color="textSecondary">
            {strained.map(([area, strain]) => `${BODY_AREA_LABELS[area]} (${strain})`).join(', ')}
          </Text>
        </Section>
      )}
      <Section title="Sources">
        <Card style={styles.sources}>
          {exercise.sources.map((key) => (
            <Text key={key} variant="caption" color="textSecondary">
              {SOURCES[key].full}
            </Text>
          ))}
        </Card>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: Spacing.xs },
  sources: { gap: Spacing.md },
});
