import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BlockHeader } from '@/components/block-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { RoutineItemRow } from '@/components/routine-item-row';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { TimeSplitBar } from '@/components/time-split-bar';
import { Spacing } from '@/constants/theme';
import { GOAL_TEMPLATES } from '@/data/goals';
import { getGym } from '@/db/gyms';
import { useSession } from '@/db/hooks';
import { buildRoutine } from '@/db/routines';
import { startSession, updatePlan } from '@/db/sessions';
import { formatDuration } from '@/lib/format';
import { adjustItem, removeItem, routineSeconds } from '@/lib/generator/generate';
import { newSeed } from '@/lib/generator/rng';
import { blockSeconds, blockSplit } from '@/lib/routine-summary';

/** The generated routine, to tweak before starting. */
export default function PreviewScreen() {
  const db = useSQLiteContext();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const session = useSession(id);
  const [busy, setBusy] = useState<'regenerate' | 'start' | null>(null);

  if (!session) return null;
  const { plan } = session;
  const total = routineSeconds(plan);

  const regenerate = async () => {
    if (session.gymId === null) return;
    setBusy('regenerate');
    try {
      const gym = await getGym(db, session.gymId);
      if (gym) await updatePlan(db, id, await buildRoutine(db, { gym, goal: plan.goal, minutes: plan.minutes, seed: newSeed() }));
    } finally {
      setBusy(null);
    }
  };

  const start = async () => {
    setBusy('start');
    await startSession(db, id);
    router.replace({ pathname: '/session/run', params: { id } });
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Button
              label="Regenerate"
              icon="refresh"
              size="small"
              variant="ghost"
              busy={busy === 'regenerate'}
              disabled={session.gymId === null}
              onPress={regenerate}
            />
          ),
        }}
      />
      <Screen
        gap={Spacing.md}
        footer={<Button label="Start session" icon="play_arrow" size="large" busy={busy === 'start'} disabled={plan.blocks.length === 0} onPress={start} />}>
        <View style={styles.summary}>
          <Text variant="title">{GOAL_TEMPLATES[plan.goal].label}</Text>
          <Text variant="small" color="textSecondary">
            {formatDuration(total / 60)} planned · {session.gymName} · {plan.blocks.length} blocks
          </Text>
          <TimeSplitBar blocks={blockSplit(plan)} accessibilityLabel="Time split by block" />
        </View>

        {plan.notes.map((note) => (
          <Card key={note} style={styles.note}>
            <Icon name="info" color="info" size={18} />
            <Text variant="small" style={styles.flex}>
              {note}
            </Text>
          </Card>
        ))}

        {plan.blocks.map((block, b) => (
          <Card key={`${b}-${block.role}`} style={styles.block}>
            <BlockHeader role={block.role} minutes={Math.round(blockSeconds(block) / 60)} />
            {block.items.map((item, i) => (
              <RoutineItemRow
                key={`${i}-${item.exerciseId}`}
                item={item}
                divider={i < block.items.length - 1}
                onAdjust={(delta) => updatePlan(db, id, adjustItem(plan, b, i, delta))}
                onSwap={
                  session.gymId === null
                    ? undefined
                    : () => router.push({ pathname: '/session/swap', params: { id, block: b, item: i } })
                }
                onRemove={() => updatePlan(db, id, removeItem(plan, b, i))}
              />
            ))}
          </Card>
        ))}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  summary: { gap: Spacing.sm, marginBottom: Spacing.sm },
  note: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  flex: { flex: 1 },
  block: { gap: 0, paddingVertical: Spacing.md },
});
