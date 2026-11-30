import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptic } from '@/lib/haptics';

import { Icon, type IconName } from './icon';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName;
  size?: 'large' | 'medium' | 'small';
  disabled?: boolean;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  size = 'medium',
  disabled = false,
  busy = false,
  style,
  accessibilityHint,
}: ButtonProps) {
  const theme = useTheme();
  const background = {
    primary: theme.tint,
    secondary: theme.surfaceRaised,
    ghost: 'transparent',
    danger: 'transparent',
  }[variant];
  const foreground = { primary: theme.onTint, secondary: theme.text, ghost: theme.tint, danger: theme.danger }[variant];

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={[
        styles.button,
        styles[size],
        { backgroundColor: background, opacity: disabled ? 0.45 : 1 },
        variant === 'danger' && { borderWidth: 1, borderColor: theme.danger },
        style,
      ]}>
      {busy ? (
        <ActivityIndicator color={foreground} />
      ) : (
        <View style={styles.content}>
          {icon && <Icon name={icon} size={size === 'small' ? 18 : 20} tint={foreground} />}
          <Text variant={size === 'large' ? 'bodyStrong' : 'smallStrong'} style={{ color: foreground, fontSize: size === 'large' ? 17 : 15 }}>
            {label}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: { borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.lg },
  large: { minHeight: 56 },
  medium: { minHeight: 48 },
  small: { minHeight: 40, borderRadius: Radius.md, paddingHorizontal: Spacing.md },
  content: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
});
