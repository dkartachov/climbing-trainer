import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { GoalDot } from '@/components/goal-dot';
import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { PressableScale } from '@/components/pressable-scale';
import { Screen } from '@/components/screen';
import { Section } from '@/components/section';
import { Text } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { summarizeEquipment } from '@/data/equipment';
import { GOAL_TEMPLATES } from '@/data/goals';
import { useActiveSession, useDoneSessions, useGyms, useWeekStats } from '@/db/hooks';
import { useTheme } from '@/hooks/use-theme';
import { resolveCurrentGym, useCurrentGymId } from '@/lib/current-gym';
import { formatDay, formatDuration, formatLongDay } from '@/lib/format';
import { haptic } from '@/lib/haptics';


export default function TrainScreen() {
  const theme = useTheme();
  const gyms = useGyms();
  const currentGymId = useCurrentGymId();
  const active = useActiveSession();
  const sessions = useDoneSessions();
  const stats = useWeekStats();
  const gym = gyms ? resolveCurrentGym(gyms, currentGymId) : null;

  return (
    <Screen tab eyebrow={formatLongDay(new Date())} title="Ready to train?">
      {active && (
        <Card highlighted onPress={() => router.push({ pathname: '/session/run', params: { id: active.id } })} accessibilityLabel="Resume session">
          <Text variant="eyebrow" color="tint">
            In progress
          </Text>
          <Text variant="heading">{GOAL_TEMPLATES[active.goal].label}</Text>
          <Text variant="small" color="textSecondary">
            {active.gymName} · tap to resume
          </Text>
        </Card>
      )}

      {gyms && (
        <Card
          onPress={() => router.push(gym ? '/gym-picker' : { pathname: '/gym/[id]', params: { id: 'new' } })}
          accessibilityLabel={gym ? `Training at ${gym.name}. Change gym` : 'Add your first gym'}
          style={styles.gymCard}>
          <View style={[styles.gymIcon, { backgroundColor: theme.surfaceRaised }]}>
            <Icon name="location_on" color="tint" />
          </View>
          <View style={styles.gymText}>
            <Text variant="caption" color="textSecondary">
              {gym ? 'Training at' : 'No gyms yet'}
            </Text>
            <Text variant="bodyStrong">{gym ? gym.name : 'Add your first gym'}</Text>
            {gym && (
              <Text variant="small" color="textSecondary" numberOfLines={1}>
                {summarizeEquipment(gym.equipment)}
              </Text>
            )}
          </View>
          <Icon name={gym ? 'unfold_more' : 'add'} color="textSecondary" />
        </Card>
      )}

      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Start session"
        disabled={!gym}
        onPress={() => {
          haptic.tap();
          router.push('/session/new');
        }}
        style={[styles.start, { backgroundColor: theme.tint, opacity: gym ? 1 : 0.45 }]}>
        <View style={styles.startText}>
          <Text variant="stat" style={{ color: theme.onTint }}>
            Start session
          </Text>
          <Text variant="smallStrong" style={{ color: theme.onTint }}>
            {gym ? 'Pick a focus and how long you have' : 'Add a gym first'}
          </Text>
        </View>
        <View style={[styles.play, { backgroundColor: theme.onTint }]}>
          <Icon name="play_arrow" tint={theme.tint} size={26} />
        </View>
      </PressableScale>

      <View style={styles.stats}>
        <Stat value={String(stats?.sessions ?? 0)} label="sessions, last 7 days" />
        <Stat value={formatDuration(stats?.minutes ?? 0)} label="time trained, last 7 days" />
      </View>

      {sessions && sessions.length > 0 && (
        <Section title="Recent">
          <Card flush>
            {sessions.slice(0, 3).map((session, i, list) => (
              <ListRow
                key={session.id}
                leading={<GoalDot goal={session.goal} />}
                title={GOAL_TEMPLATES[session.goal].label}
                subtitle={`${formatDay(session.startedAt ?? session.createdAt)} · ${session.gymName} · ${session.plannedMinutes} min`}
                trailing={session.rpe ? `RPE ${session.rpe}` : undefined}
                divider={i < list.length - 1}
                onPress={() => router.push({ pathname: '/history/[id]', params: { id: session.id } })}
              />
            ))}
          </Card>
        </Section>
      )}
    </Screen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text variant="stat">{value}</Text>
      <Text variant="caption" color="textSecondary">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  gymCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  gymIcon: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  gymText: { flex: 1, gap: 2 },
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 22,
    borderRadius: Radius.xl,
  },
  startText: { flex: 1, gap: Spacing.xs },
  play: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', gap: Spacing.md },
  stat: { flex: 1, padding: 14, borderRadius: Radius.lg, borderWidth: StyleSheet.hairlineWidth, gap: Spacing.xs },
});
