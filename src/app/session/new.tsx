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
import { GOALS, type GoalKey } from '@/data/types';
import { useGyms, useProfile } from '@/db/hooks';
import { toTrainingProfile } from '@/db/profile';
import { buildRoutine } from '@/db/routines';
import { createDraft, lastGoal } from '@/db/sessions';
import { useTheme } from '@/hooks/use-theme';
import { attempt } from '@/lib/attempt';
import { resolveCurrentGym, useCurrentGymId } from '@/lib/current-gym';
import { goalBlockers, suggestGoal, type GoalBlocker } from '@/lib/generator/generate';
import { newSeed } from '@/lib/generator/rng';
import { haptic } from '@/lib/haptics';
import { lastMinutes } from '@/lib/last-minutes';

/** Why a focus can't be picked, under its name. */
const BLOCKER_LABELS: Record<GoalBlocker, string> = {
  equipment: 'Needs more equipment',
  experience: 'Unlocks with experience',
  avoid: 'Strains a “go easy on” area',
};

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
  const blockers = goalBlockers(gym.equipment, training);
  const available = Object.fromEntries(GOALS.map((g) => [g, blockers[g] === null])) as Record<GoalKey, boolean>;
  const suggested = suggestGoal(training, available, previous);
  const chosen = goal !== null && available[goal] ? goal : suggested;

  const build = async () => {
    if (chosen === null) return;
    setBuilding(true);
    let id = 0;
    const built = await attempt(async () => {
      lastMinutes.set(minutes);
      const plan = await buildRoutine(db, { gym, goal: chosen, minutes, seed: newSeed() });
      id = await createDraft(db, { gymId: gym.id, gymName: gym.name, plan });
    }, 'Couldn’t build a routine');
    if (built) router.replace({ pathname: '/session/preview', params: { id } });
    else setBuilding(false);
  };

  const suggestedNote = previous
    ? `Suggested from your goals; last session was ${GOAL_LIST.find((g) => g.key === previous)?.label.toLowerCase()}.`
    : 'Suggested from your goals.';
  const experienceNote = GOALS.some((g) => blockers[g] === 'experience')
    ? 'Your experience and grades in Profile unlock more.'
    : null;
  const focusNote =
    chosen === null
      ? ['No focus is possible here yet. Add equipment to this gym, or check your Profile.']
      : [goal === null ? suggestedNote : null, experienceNote].filter((note) => note !== null);

  return (
    <Screen footer={<Button label="Build my routine" icon="refresh" size="large" busy={building} disabled={chosen === null} onPress={build} />}>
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
        footnote={focusNote.length > 0 ? focusNote.join(' ') : undefined}>
        <View style={styles.grid}>
          {GOAL_LIST.map((g) => {
            const selected = g.key === chosen;
            const blocker = blockers[g.key];
            const disabled = blocker !== null;
            return (
              <PressableScale
                key={g.key}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected, disabled }}
                accessibilityLabel={`${g.label}. ${blocker ? BLOCKER_LABELS[blocker] : g.blurb}`}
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
                  {blocker ? BLOCKER_LABELS[blocker] : g.blurb}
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
