import { StyleSheet, View, type ViewProps } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { PressableScale } from './pressable-scale';

type CardProps = ViewProps & {
  /** Makes the whole card a button. */
  onPress?: () => void;
  /** Outlines the card in the accent color, e.g. the current item. */
  highlighted?: boolean;
  /** No padding, for cards made of rows with their own. */
  flush?: boolean;
  accessibilityLabel?: string;
};

export function Card({ onPress, highlighted = false, flush = false, style, children, accessibilityLabel, ...props }: CardProps) {
  const theme = useTheme();
  const cardStyle = [
    styles.card,
    !flush && styles.padded,
    { backgroundColor: theme.surface, borderColor: highlighted ? theme.tint : theme.border },
    highlighted && styles.highlighted,
    style,
  ];

  if (onPress) {
    return (
      <PressableScale accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={cardStyle}>
        {children}
      </PressableScale>
    );
  }
  return (
    <View style={cardStyle} {...props}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  padded: { padding: Spacing.lg, gap: Spacing.sm },
  highlighted: { borderWidth: 1.5 },
});
