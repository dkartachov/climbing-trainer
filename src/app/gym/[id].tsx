import { router, Stack, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Screen } from '@/components/screen';
import { Section } from '@/components/section';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { EQUIPMENT, EQUIPMENT_CATEGORIES, GYM_PRESETS, type Equipment, type GymEquipment } from '@/data/equipment';
import { useGym } from '@/db/hooks';
import { deleteGym, saveGym, type Gym } from '@/db/gyms';
import { useTheme } from '@/hooks/use-theme';
import { attempt } from '@/lib/attempt';
import { getCurrentGymId, setCurrentGymId } from '@/lib/current-gym';

/** Creates a gym (`id` "new") or edits one. */
export default function GymScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const gym = useGym(isNew ? null : Number(id));
  // While leaving after a delete, so "no longer exists" doesn't flash.
  const [deleted, setDeleted] = useState(false);

  if (deleted) return null;
  if (!isNew && gym === undefined) return null;
  if (!isNew && gym === null) {
    return (
      <Screen>
        <Text color="textSecondary">This gym no longer exists.</Text>
      </Screen>
    );
  }
  return <GymForm gym={isNew ? null : gym!} onDeleted={() => setDeleted(true)} />;
}

/** The form's contents as text, to tell whether anything changed. */
function fingerprint(name: string, notes: string, equipment: GymEquipment) {
  const entries = Object.entries(equipment).map(([key, options]) => [key, [...options].sort()] as const);
  return JSON.stringify([name, notes, entries.sort(([a], [b]) => a.localeCompare(b))]);
}

function GymForm({ gym, onDeleted }: { gym: Gym | null; onDeleted: () => void }) {
  const db = useSQLiteContext();
  const [name, setName] = useState(gym?.name ?? '');
  const [notes, setNotes] = useState(gym?.notes ?? '');
  const [equipment, setEquipment] = useState<GymEquipment>(gym?.equipment ?? {});
  const [saving, setSaving] = useState(false);
  // Saved or deleted, so leaving loses nothing.
  const [leaving, setLeaving] = useState(false);
  const [initial] = useState(() => fingerprint(name, notes, equipment));
  const canSave = name.trim().length > 0 && !saving;

  const changed = fingerprint(name, notes, equipment) !== initial;
  const allowLeaving = usePreventRemove(changed && !leaving, ({ repeat }) => {
    Alert.alert('Discard changes?', 'This gym has changes that aren’t saved.', [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          setLeaving(true);
          repeat();
        },
      },
    ]);
  });
  const leave = () => {
    setLeaving(true);
    allowLeaving();
    router.back();
  };

  const save = async () => {
    setSaving(true);
    const saved = await attempt(async () => {
      const id = await saveGym(db, { name, notes, equipment }, gym?.id);
      // A new gym becomes the one you train at.
      if (!gym || getCurrentGymId() === null) setCurrentGymId(id);
    });
    if (saved) leave();
    else setSaving(false);
  };

  const remove = () => {
    if (!gym) return;
    Alert.alert(`Delete ${gym.name}?`, 'Past sessions there stay in your history.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const done = await attempt(async () => {
            await deleteGym(db, gym.id);
            onDeleted();
          }, 'Couldn’t delete it');
          if (done) leave();
        },
      },
    ]);
  };

  const toggle = (key: Equipment['key']) => {
    setEquipment((current) => {
      const next = { ...current };
      if (next[key as keyof GymEquipment] !== undefined) delete next[key as keyof GymEquipment];
      else next[key as keyof GymEquipment] = [];
      return next;
    });
  };

  const toggleOption = (item: Equipment, option: string) => {
    setEquipment((current) => {
      const key = item.key as keyof GymEquipment;
      const options = current[key] ?? [];
      const has = options.includes(option);
      const next = item.detail?.multiple
        ? has
          ? options.filter((o) => o !== option)
          : [...options, option]
        : has
          ? []
          : [option];
      return { ...current, [key]: next };
    });
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: gym ? 'Edit gym' : 'New gym',
          headerRight: () => <Button label="Save" size="small" variant="ghost" onPress={save} disabled={!canSave} />,
        }}
      />
      <Screen
        footer={gym ? <Button label="Delete gym" variant="danger" icon="delete" onPress={remove} /> : undefined}>
        <TextField label="Name" value={name} onChangeText={setName} placeholder="e.g. Home, Boulder Barn" autoFocus={!gym} />

        <Section title="Start from a preset" footnote="Replaces the equipment below.">
          <View style={styles.wrap}>
            {GYM_PRESETS.map((preset) => (
              <Chip
                key={preset.key}
                label={preset.label}
                selected={false}
                size="small"
                onPress={() => setEquipment(structuredClone(preset.equipment) as GymEquipment)}
              />
            ))}
          </View>
        </Section>

        {EQUIPMENT_CATEGORIES.map((category) => {
          const items = EQUIPMENT.filter((e) => e.category === category.key);
          const count = items.filter((e) => equipment[e.key] !== undefined).length;
          return (
            <Section key={category.key} title={category.label} aside={`${count} of ${items.length}`}>
              <View style={styles.wrap}>
                {items.map((item) =>
                  'detail' in item && equipment[item.key] !== undefined ? (
                    <DetailCard
                      key={item.key}
                      item={item}
                      selected={equipment[item.key] ?? []}
                      onToggle={() => toggle(item.key)}
                      onToggleOption={(option) => toggleOption(item, option)}
                    />
                  ) : (
                    <Chip
                      key={item.key}
                      label={item.label}
                      selected={equipment[item.key] !== undefined}
                      check
                      onPress={() => toggle(item.key)}
                    />
                  )
                )}
              </View>
            </Section>
          );
        })}

        <TextField label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="Opening hours, which wall is steep…" />
      </Screen>
    </>
  );
}

/** A selected piece of equipment with details, e.g. a hangboard and its edges. */
function DetailCard({
  item,
  selected,
  onToggle,
  onToggleOption,
}: {
  item: Equipment;
  selected: string[];
  onToggle: () => void;
  onToggleOption: (option: string) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.detail, { backgroundColor: theme.tintSoft, borderColor: theme.tint }]}>
      <Chip label={item.label} selected check onPress={onToggle} size="small" />
      <Text variant="caption" color="textSecondary">
        {item.detail!.label}
      </Text>
      <View style={styles.wrap}>
        {item.detail!.options.map((option) => (
          <Chip
            key={option.key}
            label={option.label}
            selected={selected.includes(option.key)}
            size="small"
            onPress={() => onToggleOption(option.key)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  detail: { width: '100%', padding: Spacing.md, gap: Spacing.sm, borderRadius: Radius.md, borderWidth: 1 },
});
