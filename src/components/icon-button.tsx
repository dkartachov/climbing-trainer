import { StyleSheet } from 'react-native';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptic } from '@/lib/haptics';

import { Icon, type IconName } from './icon';
import { PressableScale } from './pressable-scale';

type IconButtonProps = {
  icon: IconName;
  /** Read by screen readers: what the button does. */
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** `plain` has no background, for headers. */
  variant?: 'filled' | 'plain';
};

export function IconButton({ icon, label, onPress, disabled = false, variant = 'filled' }: IconButtonProps) {
  const theme = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      pressedScale={0.9}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={[
        styles.button,
        { backgroundColor: variant === 'filled' ? theme.surfaceRaised : 'transparent', opacity: disabled ? 0.4 : 1 },
      ]}>
      <Icon name={icon} size={20} color="text" />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
});
