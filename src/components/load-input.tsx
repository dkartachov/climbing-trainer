import { useState } from 'react';
import { Keyboard, StyleSheet, TextInput } from 'react-native';

import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatLoad, parseLoad, stepLoad, type LoadKind } from '@/lib/progression';

import { Stepper } from './stepper';

type LoadInputProps = {
  kind: LoadKind;
  /** In kg; null when not entered. */
  value: number | null;
  onChange: (update: (value: number | null) => number | null) => void;
};

/** A load in kg, typed or changed with − and +. */
export function LoadInput({ kind, value, onChange }: LoadInputProps) {
  const theme = useTheme();
  // What's being typed, while the field has focus; otherwise it shows the value.
  const [draft, setDraft] = useState<string | null>(null);
  const display = value === null ? 'Not set' : formatLoad(value, kind);

  const step = (delta: number) => {
    Keyboard.dismiss();
    setDraft(null);
    onChange((current) => stepLoad(current, delta, kind));
  };

  return (
    <Stepper
      label="Load"
      display={display}
      onDecrement={() => step(-1)}
      onIncrement={() => step(1)}
      canDecrement={kind === 'added' || value !== null}>
      <TextInput
        accessibilityLabel="Load in kilograms"
        value={draft ?? display}
        onFocus={() => setDraft(value === null ? '' : String(value))}
        onBlur={() => setDraft(null)}
        onChangeText={(text) => {
          setDraft(text);
          const parsed = parseLoad(text, kind);
          if (parsed !== undefined) onChange(() => parsed);
        }}
        keyboardType="numeric"
        returnKeyType="done"
        selectTextOnFocus
        maxLength={10}
        selectionColor={theme.tint}
        cursorColor={theme.tint}
        style={[styles.input, { color: theme.text }]}
      />
    </Stepper>
  );
}

const styles = StyleSheet.create({
  input: {
    minWidth: 72,
    minHeight: 44,
    paddingVertical: 0,
    textAlign: 'center',
    fontFamily: Fonts.body,
    fontWeight: 600,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
});
