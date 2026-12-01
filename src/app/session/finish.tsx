import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Screen } from '@/components/screen';
import { Section } from '@/components/section';
import { TextField } from '@/components/text-field';
import { Spacing } from '@/constants/theme';
import { deleteSession, finishSession } from '@/db/sessions';
import { attempt } from '@/lib/attempt';
import { haptic } from '@/lib/haptics';

const RPE_HINTS: Record<number, string> = {
  1: 'Very easy',
  3: 'Easy',
  5: 'Moderate',
  7: 'Hard',
  9: 'Very hard',
  10: 'Maximal',
};

/** Rate the session (RPE) and add notes, or discard it. */
export default function FinishScreen() {
  const db = useSQLiteContext();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const [rpe, setRpe] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    if (!(await attempt(() => finishSession(db, id, rpe, notes.trim())))) {
      setSaving(false);
      return;
    }
    haptic.success();
    // Close the checklist under this screen too, so Back from the summary goes to Train.
    router.dismissTo('/');
    router.push({ pathname: '/history/[id]', params: { id } });
  };

  const discard = () =>
    Alert.alert('Discard this session?', 'It won’t be saved to your history.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: async () => {
          if (await attempt(() => deleteSession(db, id), 'Couldn’t discard it')) router.dismissTo('/');
        },
      },
    ]);

  return (
    <Screen
      footer={
        <>
          <Button label="Save session" size="large" busy={saving} onPress={save} />
          <Button label="Discard session" variant="ghost" disabled={saving} onPress={discard} />
        </>
      }>
      <Section title="How hard was it?" aside={rpe ? `RPE ${rpe}${RPE_HINTS[rpe] ? ` · ${RPE_HINTS[rpe]}` : ''}` : 'RPE'} footnote="1 is very easy, 10 is all you had.">
        <View style={styles.rpe}>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((value) => (
            <Chip key={value} label={String(value)} selected={rpe === value} onPress={() => setRpe(value)} />
          ))}
        </View>
      </Section>
      <TextField label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="What went well, what to change next time" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  rpe: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
});
