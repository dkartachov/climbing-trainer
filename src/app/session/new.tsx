import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { Screen } from '@/components/screen';
import { Section } from '@/components/section';
import { Text } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { DURATIONS, GOAL_LIST } from '@/data/goals';
import type { GoalKey } from '@/data/types';
import { useGyms, useProfile } from '@/db/hooks';
import { toTrainingProfile } from '@/db/profile';
import { buildRoutine } from '@/db/routines';
import { createDraft, lastGoal } from '@/db/sessions';
import { useTheme } from '@/hooks/use-theme';
import { resolveCurrentGym, useCurrentGymId } from '@/lib/current-gym';
import { goalAvailability, suggestGoal } from '@/lib/generator/generate';
import { newSeed } from '@/lib/generator/rng';
import { haptic } from '@/lib/haptics';
import { storedSetting } from '@/lib/stored-setting';

const lastMinutes = storedSetting<number>('lastSessionMinutes', 60, (s) => {
  const n = Number(s);
  return DURATIONS.some((d) => d === n) ? n : null;
});

/** Pick the gym, focus and time, then build a routine to preview. */
export default function NewSessionScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const gyms = useGyms();
  const profile = useProfile();
  const gym = resolveCurrentGym(gyms ?? [], useCurrentGymId());
  const [goal, setGoal] = useState<GoalKey | null>(null);
  const [minutes, setMinutes] = useState(lastMinutes.get());
  const [previous, setPrevious] = useState<GoalKey | null | undefined>(undefined);
  const [building, setBuilding] = useState(false);

  useEffect(() => {
    lastGoal(db).then(setPrevious, () => setPrevious(null));
  }, [db]);

  if (!gyms || !profile || previous === undefined) return null;
  if (!gym) {
    return (
      <Screen>
        <Text color="textSecondary">Add a gym first, so the routine knows what equipment you have.</Text>
        <Button label="Add a gym" onPress={() => router.replace({ pathname: '/gym/[id]', params: { id: 'new' } })} />
      </Screen>
    );
  }

  const training = toTrainingProfile(profile);
  const available = goalAvailability(gym.equipment, training);
  const suggested = suggestGoal(training, available, previous);
  const chosen = goal !== null && available[goal] ? goal : suggested;

  const build = async () => {
    setBuilding(true);
    try {
      lastMinutes.set(minutes);
      const plan = await buildRoutine(db, { gym, goal: chosen, minutes, seed: newSeed() });
      const id = await createDraft(db, { gymId: gym.id, gymName: gym.name, plan });
      router.replace({ pathname: '/session/preview', params: { id } });
    } finally {
      setBuilding(false);
    }
  };

  return (
    <Screen footer={<Button label="Build my routine" icon="refresh" size="large" busy={building} onPress={build} />}>
      <Card onPress={() => router.push('/gym-picker')} style={styles.gym} accessibilityLabel={`Gym: ${gym.name}. Change`}>
        <Icon name="location_on" color="tint" size={20} />
        <Text variant="bodyStrong" style={styles.flex}>
          {gym.name}
        </Text>
        <Text variant="smallStrong" color="tint">
          Change
        </Text>
      </Card>

      <Section
        title="Focus"
        footnote={
          goal === null
            ? previous
              ? `Suggested from your goals; last session was ${GOAL_LIST.find((g) => g.key === previous)?.label.toLowerCase()}.`
              : 'Suggested from your goals.'
            : undefined
        }>
        <View style={styles.grid}>
          {GOAL_LIST.map((g) => {
            const selected = g.key === chosen;
            const disabled = !available[g.key];
            return (
              <PressableScale
                key={g.key}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected, disabled }}
                accessibilityLabel={`${g.label}. ${disabled ? 'Not possible with this gym’s equipment' : g.blurb}`}
                disabled={disabled}
                onPress={() => {
                  haptic.select();
                  setGoal(g.key);
                }}
                style={[
                  styles.goal,
                  {
                    backgroundColor: selected ? theme.tintSoft : theme.surface,
                    borderColor: selected ? theme.tint : theme.border,
                    opacity: disabled ? 0.4 : 1,
                  },
                ]}>
                <Text variant="bodyStrong">{g.label}</Text>
                <Text variant="caption" color="textSecondary">
                  {disabled ? 'Needs more equipment' : g.blurb}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      </Section>

      <Section title="Time" aside={`${minutes} min`}>
        <View style={styles.durations}>
          {DURATIONS.map((d) => {
            const selected = d === minutes;
            return (
              <PressableScale
                key={d}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${d} minutes`}
                onPress={() => {
                  haptic.select();
                  setMinutes(d);
                }}
                style={[styles.duration, { backgroundColor: selected ? theme.tint : theme.surface }]}>
                <Text variant="smallStrong" style={{ color: selected ? theme.onTint : theme.text }}>
                  {d}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gym: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  goal: { width: '48.5%', flexGrow: 1, padding: 14, gap: 6, borderRadius: Radius.lg, borderWidth: 1.5 },
  durations: { flexDirection: 'row', gap: 6 },
  duration: { flex: 1, minHeight: 48, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
});
