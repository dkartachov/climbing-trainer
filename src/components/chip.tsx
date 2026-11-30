import { StyleSheet } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptic } from '@/lib/haptics';

import { Icon } from './icon';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Shows a check mark when selected (toggles), rather than just the color (single choice). */
  check?: boolean;
  size?: 'medium' | 'small';
  disabled?: boolean;
};

/** A toggle or a choice among a few options. */
export function Chip({ label, selected, onPress, check = false, size = 'medium', disabled = false }: ChipProps) {
  const theme = useTheme();
  return (
    <PressableScale
      accessibilityRole={check ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={[
        styles.chip,
        size === 'small' && styles.small,
        {
          backgroundColor: selected ? theme.tintSoft : theme.surface,
          borderColor: selected ? theme.tint : theme.border,
          opacity: disabled ? 0.4 : 1,
        },
      ]}>
      {check && selected && <Icon name="check" size={16} color="tint" />}
      <Text variant={size === 'small' ? 'caption' : 'small'} color={selected ? 'onTintSoft' : 'text'} style={selected && styles.selectedText}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  small: { minHeight: 36, paddingHorizontal: 10, borderRadius: Radius.sm },
  selectedText: { fontWeight: 600 },
});
