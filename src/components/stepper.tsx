import { StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { IconButton } from './icon-button';
import { Text } from './text';

type StepperProps = {
  label: string;
  /** Shown between the buttons, e.g. "4 sets" or "+12 kg". */
  display: string;
  onDecrement: () => void;
  onIncrement: () => void;
  canDecrement?: boolean;
  canIncrement?: boolean;
};

/** A value changed with − and + buttons. */
export function Stepper({ label, display, onDecrement, onIncrement, canDecrement = true, canIncrement = true }: StepperProps) {
  const theme = useTheme();
  return (
    <View
      style={[styles.stepper, { backgroundColor: theme.surfaceRaised }]}
      accessibilityLabel={`${label}: ${display}`}>
      <IconButton icon="remove" label={`Less ${label.toLowerCase()}`} onPress={onDecrement} disabled={!canDecrement} variant="plain" />
      <Text variant="smallStrong" style={styles.value}>
        {display}
      </Text>
      <IconButton icon="add" label={`More ${label.toLowerCase()}`} onPress={onIncrement} disabled={!canIncrement} variant="plain" />
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: Radius.md, paddingHorizontal: Spacing.xs },
  value: { minWidth: 64, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
