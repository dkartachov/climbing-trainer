import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { BlockHeader } from '@/components/block-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { getExercise } from '@/data/exercises';
import { GOAL_TEMPLATES } from '@/data/goals';
import { useSession, useSessionSets } from '@/db/hooks';
import { deleteSession } from '@/db/sessions';
import { attempt } from '@/lib/attempt';
import { formatDay, formatDuration } from '@/lib/format';
import { describeDose } from '@/lib/generator/dose';
import { formatLoad } from '@/lib/progression';
import { setCount, setsFor } from '@/lib/session-progress';
import { sessionMinutes } from '@/lib/session-time';

/** A finished session: what was planned, what was done, loads, RPE and notes. */
export default function SessionDetailScreen() {
  const db = useSQLiteContext();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const session = useSession(id);
  const sets = useSessionSets(id);
  // While leaving after a delete, so the "was deleted" message doesn't flash.
  const [deleting, setDeleting] = useState(false);

  if (deleting) return null;
  if (session === null) {
    return (
      <Screen>
        <Text color="textSecondary">This session was deleted.</Text>
      </Screen>
    );
  }
  if (!session || !sets) return null;

  const minutes = sessionMinutes(session);

  const remove = () =>
    Alert.alert('Delete this session?', 'Its logged sets are deleted too, so they no longer count towards load suggestions.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setDeleting(true);
          if (await attempt(() => deleteSession(db, id), 'Couldn’t delete it')) router.back();
          else setDeleting(false);
        },
      },
    ]);

  return (
    <Screen footer={<Button label="Delete session" variant="danger" icon="delete" onPress={remove} />}>
      <View style={styles.summary}>
        <Text variant="eyebrow" color="textSecondary">
          {formatDay(session.startedAt ?? session.createdAt)} · {session.gymName}
        </Text>
        <Text variant="title">{GOAL_TEMPLATES[session.goal].label}</Text>
        <Text variant="small" color="textSecondary">
          {formatDuration(minutes)} · planned {session.plannedMinutes} min{session.rpe ? ` · RPE ${session.rpe}` : ''}
        </Text>
      </View>
      {session.notes.length > 0 && (
        <Card>
          <Text variant="small">{session.notes}</Text>
        </Card>
      )}
      {session.plan.blocks.map((block, b) => (
        <Card key={b}>
          <BlockHeader role={block.role} />
          {block.items.map((item, i) => {
            const exercise = getExercise(item.exerciseId);
            if (!exercise) return null;
            const logged = setsFor(sets, b, i);
            const done = logged.filter((s) => s.done);
            const total = setCount(session.plan, b, i);
            const loads = [...new Set(done.flatMap((s) => (s.loadKg === null ? [] : [s.loadKg])))];
            return (
              <View key={i} style={styles.item}>
                <Icon
                  name={done.length === 0 ? 'remove' : done.length >= total ? 'check_circle' : 'radio_button_unchecked'}
                  color={done.length === 0 ? 'textFaint' : 'tint'}
                  size={20}
                />
                <View style={styles.flex}>
                  <Text variant="bodyStrong">{exercise.name}</Text>
                  <Text variant="small" color="textSecondary">
                    {exercise.dose.kind === 'sets' ? `${done.length} of ${total} sets` : done.length ? 'Done' : 'Skipped'}
                    {loads.length > 0 ? ` · ${loads.map((l) => formatLoad(l, exercise.load)).join(', ')}` : ''}
                    {exercise.dose.kind === 'time' ? ` · ${describeDose(exercise.dose, item.amount)}` : ''}
                  </Text>
                </View>
              </View>
            );
          })}
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { gap: Spacing.xs },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, paddingVertical: 6 },
  flex: { flex: 1 },
});
