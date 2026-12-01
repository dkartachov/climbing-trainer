import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BlockHeader } from '@/components/block-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { LoadInput } from '@/components/load-input';
import { PressableScale } from '@/components/pressable-scale';
import { ScrollView } from '@/components/scroll-view';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { TimeSplitBar } from '@/components/time-split-bar';
import { Radius, Spacing } from '@/constants/theme';
import { getExercise } from '@/data/exercises';
import { GOAL_TEMPLATES } from '@/data/goals';
import { useSession, useSessionSets } from '@/db/hooks';
import { clearSets, saveSets, type Session, type SessionSet } from '@/db/sessions';
import { useKeyboardOverlap } from '@/hooks/use-keyboard-overlap';
import { useTheme } from '@/hooks/use-theme';
import { attempt } from '@/lib/attempt';
import { formatClock } from '@/lib/format';
import { describeDose } from '@/lib/generator/dose';
import { routineSeconds } from '@/lib/generator/generate';
import type { RoutineItem } from '@/lib/generator/types';
import { haptic } from '@/lib/haptics';
import { formatLoad } from '@/lib/progression';
import { blockSplit } from '@/lib/routine-summary';
import { currentItem, finishedBlocks, isItemFinished, isItemSkipped, setCount, setsFor } from '@/lib/session-progress';

/** The session checklist: one exercise at a time, tick sets, log loads. */
export default function RunScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const session = useSession(id);
  const sets = useSessionSets(id);

  if (session === undefined || !sets) return null;
  if (session?.status !== 'active') {
    return (
      <Screen tab title="Session over">
        <Text color="textSecondary">This session is no longer in progress.</Text>
        <Button label="Back to Train" onPress={() => router.dismissTo('/')} />
      </Screen>
    );
  }
  return <Checklist session={session} sets={sets} />;
}

function Checklist({ session, sets }: { session: Session; sets: SessionSet[] }) {
  useKeepAwake();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { ref, overlap } = useKeyboardOverlap();
  const { plan } = session;
  const current = currentItem(plan, sets);
  // An item the user tapped open; otherwise the current one is open.
  const [opened, setOpened] = useState<string | null>(null);
  const openKey = opened ?? (current ? `${current.blockIndex}-${current.itemIndex}` : null);

  const finish = () => router.push({ pathname: '/session/finish', params: { id: session.id } });

  return (
    <View
      ref={ref}
      collapsable={false}
      style={[styles.root, { backgroundColor: theme.background, paddingBottom: overlap }]}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.md, borderBottomColor: theme.border }]}>
        <View style={styles.headerRow}>
          <View style={styles.flex}>
            <Text variant="small" color="textSecondary">
              {GOAL_TEMPLATES[plan.goal].label} · {session.gymName}
            </Text>
            <Clock startedAt={session.startedAt} plannedSeconds={routineSeconds(plan)} />
          </View>
          <Button label="Finish" variant={current ? 'secondary' : 'primary'} size="small" onPress={finish} />
        </View>
        <TimeSplitBar
          blocks={blockSplit(plan)}
          doneThrough={finishedBlocks(plan, sets)}
          height={6}
          accessibilityLabel={`${finishedBlocks(plan, sets)} of ${plan.blocks.length} blocks done`}
        />
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + Spacing.xxl }]}>
        {plan.blocks.map((block, b) => (
          <View key={b} style={styles.block}>
            <BlockHeader role={block.role} />
            {block.items.map((item, i) => {
              const key = `${b}-${i}`;
              return key === openKey ? (
                <OpenItem key={key} session={session} sets={sets} blockIndex={b} itemIndex={i} item={item} onCollapse={() => setOpened(null)} />
              ) : (
                <ClosedItem
                  key={key}
                  item={item}
                  finished={isItemFinished(plan, sets, b, i)}
                  skipped={isItemSkipped(plan, sets, b, i)}
                  onPress={() => setOpened(key)}
                />
              );
            })}
          </View>
        ))}
        {!current && (
          <Card highlighted style={styles.done}>
            <Icon name="flag" color="tint" size={28} />
            <Text variant="heading">All done</Text>
            <Text variant="small" color="textSecondary">
              Rate how hard it felt and save the session.
            </Text>
            <Button label="Finish session" onPress={finish} />
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

function Clock({ startedAt, plannedSeconds }: { startedAt: string | null; plannedSeconds: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const elapsed = startedAt ? (now - new Date(startedAt).getTime()) / 1000 : 0;
  return (
    <Text variant="stat" accessibilityLabel={`Elapsed ${formatClock(elapsed)} of ${formatClock(plannedSeconds)}`}>
      {formatClock(elapsed)}
      <Text variant="small" color="textSecondary">
        {'  '}/ {formatClock(plannedSeconds)}
      </Text>
    </Text>
  );
}

function ClosedItem({ item, finished, skipped, onPress }: { item: RoutineItem; finished: boolean; skipped: boolean; onPress: () => void }) {
  const theme = useTheme();
  const exercise = getExercise(item.exerciseId);
  if (!exercise) return null;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${exercise.name}${finished ? (skipped ? ', skipped' : ', done') : ''}`}
      onPress={onPress}
      pressedScale={0.99}
      style={[styles.closed, { backgroundColor: finished ? 'transparent' : theme.surface, borderColor: theme.border }]}>
      <Icon
        name={finished ? (skipped ? 'remove' : 'check_circle') : 'radio_button_unchecked'}
        color={finished ? 'textSecondary' : 'textFaint'}
        size={22}
      />
      <Text
        variant="body"
        color={finished ? 'textSecondary' : 'text'}
        style={[styles.flex, finished && { textDecorationLine: 'line-through' }]}
        numberOfLines={1}>
        {exercise.name}
      </Text>
      <Text variant="caption" color="textSecondary">
        {describeDose(exercise.dose, item.amount).split(' · ')[0]}
      </Text>
    </PressableScale>
  );
}

function OpenItem({
  session,
  sets,
  blockIndex,
  itemIndex,
  item,
  onCollapse,
}: {
  session: Session;
  sets: SessionSet[];
  blockIndex: number;
  itemIndex: number;
  item: RoutineItem;
  onCollapse: () => void;
}) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const exercise = getExercise(item.exerciseId)!;
  const logged = setsFor(sets, blockIndex, itemIndex);
  const count = setCount(session.plan, blockIndex, itemIndex);
  const lastLoad = [...logged].reverse().find((s) => s.loadKg !== null)?.loadKg;
  // An added weight starts at bodyweight (0); a weight held stays empty until it's entered.
  const [load, setLoad] = useState<number | null>(lastLoad ?? item.targetLoad ?? (exercise.load === 'added' ? 0 : null));

  const toLog = (setIndex: number, done: boolean): SessionSet => ({
    blockIndex,
    itemIndex,
    setIndex,
    exerciseId: exercise.id,
    done,
    loadKg: exercise.load && done ? load : null,
  });

  /** Ticks a set, or puts a ticked one back to to-do. */
  const toggle = (setIndex: number) => {
    if (logged.find((s) => s.setIndex === setIndex)?.done) {
      void attempt(() => clearSets(db, session.id, { blockIndex, itemIndex, setIndex }));
    } else {
      haptic.select();
      void attempt(() => saveSets(db, session.id, [toLog(setIndex, true)]));
    }
  };

  /** Puts a finished item back to to-do, e.g. when it was ticked or skipped by mistake. */
  const reset = async () => {
    if (await attempt(() => clearSets(db, session.id, { blockIndex, itemIndex }))) onCollapse();
  };

  /**
   * Moves on. `allDone` ticks every set ("Done, next" when nothing was ticked one by one); otherwise
   * sets not ticked are recorded as missed ("Skip", or "Next" after ticking some).
   */
  const finishItem = async (allDone: boolean) => {
    const missing = Array.from({ length: count }, (_, s) => s).filter((s) => {
      const existing = logged.find((l) => l.setIndex === s);
      return allDone ? !existing?.done : !existing;
    });
    if (!(await attempt(() => saveSets(db, session.id, missing.map((s) => toLog(s, allDone)))))) return;
    if (allDone) haptic.success();
    onCollapse();
  };

  const anyDone = logged.some((s) => s.done);
  const finished = isItemFinished(session.plan, sets, blockIndex, itemIndex);

  return (
    <Card highlighted style={styles.open}>
      <View style={styles.openTitle}>
        <Text variant="heading" style={styles.flex}>
          {exercise.name}
        </Text>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`How to do ${exercise.name}`}
          hitSlop={8}
          onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: exercise.id } })}>
          <Icon name="info" color="textSecondary" />
        </PressableScale>
      </View>
      <Text variant="smallStrong" color="tint">
        {describeDose(exercise.dose, item.amount)}
        {item.grade ? ` · ${item.grade}` : ''}
      </Text>
      <Text variant="small" color="textSecondary">
        {exercise.instructions}
      </Text>

      {exercise.load && (
        <View style={styles.loadRow}>
          <Text variant="small" style={styles.flex}>
            {exercise.load === 'added' ? 'Added weight' : 'Weight'}
            {item.targetLoad !== undefined ? ` (suggested ${formatLoad(item.targetLoad, exercise.load)})` : ''}
          </Text>
          <LoadInput kind={exercise.load} value={load} onChange={setLoad} />
        </View>
      )}

      {exercise.dose.kind === 'sets' && (
        <View style={styles.sets}>
          {Array.from({ length: count }, (_, s) => {
            const row = logged.find((l) => l.setIndex === s);
            const done = row?.done ?? false;
            return (
              <PressableScale
                key={s}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: done }}
                accessibilityLabel={`Set ${s + 1}`}
                onPress={() => toggle(s)}
                style={[styles.set, { backgroundColor: done ? theme.tintSoft : theme.surfaceRaised, borderColor: done ? theme.tint : 'transparent' }]}>
                <Icon name={done ? 'check_circle' : 'radio_button_unchecked'} color={done ? 'tint' : 'textSecondary'} />
                <Text variant="body" style={styles.flex}>
                  Set {s + 1}
                </Text>
                {row?.loadKg !== null && row?.loadKg !== undefined && exercise.load && (
                  <Text variant="small" color="textSecondary">
                    {formatLoad(row.loadKg, exercise.load)}
                  </Text>
                )}
                {row && !row.done && (
                  <Text variant="small" color="textSecondary">
                    missed
                  </Text>
                )}
              </PressableScale>
            );
          })}
        </View>
      )}

      <View style={styles.buttons}>
        {finished ? (
          <Button label="Redo" variant="secondary" style={styles.flex} accessibilityHint="Puts every set back to to-do" onPress={reset} />
        ) : (
          <Button label="Skip" variant="secondary" style={styles.flex} onPress={() => finishItem(false)} />
        )}
        <Button
          label={exercise.dose.kind === 'sets' && anyDone ? 'Next' : 'Done, next'}
          style={styles.wide}
          onPress={() => finishItem(exercise.dose.kind === 'time' || !anyDone)}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  wide: { flex: 2 },
  header: { paddingHorizontal: Spacing.screen, paddingBottom: Spacing.md, gap: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  list: { padding: Spacing.screen, gap: Spacing.xl },
  block: { gap: Spacing.sm },
  closed: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, minHeight: 52, borderRadius: Radius.md, borderWidth: StyleSheet.hairlineWidth },
  open: { gap: Spacing.md },
  openTitle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  loadRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  sets: { gap: Spacing.sm },
  set: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 48, paddingHorizontal: Spacing.md, borderRadius: Radius.md, borderWidth: 1 },
  buttons: { flexDirection: 'row', gap: Spacing.sm },
  done: { alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.xl },
});
