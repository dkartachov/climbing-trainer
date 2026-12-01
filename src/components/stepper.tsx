import { useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { IconButton } from './icon-button';
import { Text } from './text';

/** Time between steps while a button is held. */
const REPEAT_MS = 100;

type StepperProps = {
  label: string;
  /** Shown between the buttons, e.g. "4 sets" or "+12 kg". */
  display: string;
  onDecrement: () => void;
  onIncrement: () => void;
  canDecrement?: boolean;
  canIncrement?: boolean;
  /** Shown instead of `display`, e.g. an input to type the value. */
  children?: ReactNode;
};

/** A value changed with − and + buttons; holding one keeps going. */
export function Stepper({
  label,
  display,
  onDecrement,
  onIncrement,
  canDecrement = true,
  canIncrement = true,
  children,
}: StepperProps) {
  const theme = useTheme();
  const decrement = useHoldRepeat(onDecrement, canDecrement);
  const increment = useHoldRepeat(onIncrement, canIncrement);
  return (
    <View
      style={[styles.stepper, { backgroundColor: theme.surfaceRaised }]}
      accessibilityLabel={`${label}: ${display}`}>
      <IconButton icon="remove" label={`Less ${label.toLowerCase()}`} onPress={onDecrement} disabled={!canDecrement} variant="plain" {...decrement} />
      {children ?? (
        <Text variant="smallStrong" style={styles.value}>
          {display}
        </Text>
      )}
      <IconButton icon="add" label={`More ${label.toLowerCase()}`} onPress={onIncrement} disabled={!canIncrement} variant="plain" {...increment} />
    </View>
  );
}

/** Press handlers that repeat `step` while the button is held, until it's released or disabled. */
function useHoldRepeat(step: () => void, enabled: boolean) {
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const latest = useRef(step);

  useEffect(() => {
    latest.current = step;
  }, [step]);

  useEffect(() => {
    if (!enabled) clearInterval(timer.current);
  }, [enabled]);

  useEffect(() => () => clearInterval(timer.current), []);

  return {
    onLongPress: () => {
      clearInterval(timer.current);
      timer.current = setInterval(() => latest.current(), REPEAT_MS);
    },
    onPressOut: () => clearInterval(timer.current),
  };
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: Radius.md, paddingHorizontal: Spacing.xs },
  value: { minWidth: 64, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
