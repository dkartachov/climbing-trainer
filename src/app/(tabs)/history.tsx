import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { Card } from '@/components/card';
import { GoalDot } from '@/components/goal-dot';
import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { GOAL_TEMPLATES } from '@/data/goals';
import { useDoneSessions } from '@/db/hooks';
import { formatDay, formatDuration } from '@/lib/format';

export default function HistoryScreen() {
  const sessions = useDoneSessions();

  return (
    <Screen tab title="History">
      {sessions?.length === 0 && (
        <Card style={styles.empty}>
          <Icon name="history" size={32} color="tint" />
          <Text variant="heading">No sessions yet</Text>
          <Text variant="small" color="textSecondary" style={styles.center}>
            Finished sessions show up here, with what you did and the loads you used.
          </Text>
        </Card>
      )}
      {sessions && sessions.length > 0 && (
        <Card flush>
          {sessions.map((session, i) => {
            const minutes =
              session.startedAt && session.endedAt
                ? (new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime()) / 60000
                : session.plannedMinutes;
            return (
              <ListRow
                key={session.id}
                leading={<GoalDot goal={session.goal} />}
                title={GOAL_TEMPLATES[session.goal].label}
                subtitle={`${formatDay(session.startedAt ?? session.createdAt)} · ${session.gymName} · ${formatDuration(minutes)}`}
                trailing={session.rpe ? `RPE ${session.rpe}` : undefined}
                divider={i < sessions.length - 1}
                onPress={() => router.push({ pathname: '/history/[id]', params: { id: session.id } })}
              />
            );
          })}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.xxl },
  center: { textAlign: 'center' },
});
