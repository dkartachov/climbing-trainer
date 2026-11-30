import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon } from './icon';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

type ListRowProps = {
  title: string;
  subtitle?: string;
  /** Left of the text, e.g. a colored dot. */
  leading?: ReactNode;
  /** Right of the text, e.g. "RPE 8". */
  trailing?: ReactNode;
  onPress?: () => void;
  /** Draws a divider under the row (all rows of a card except the last). */
  divider?: boolean;
};

export function ListRow({ title, subtitle, leading, trailing, onPress, divider = false }: ListRowProps) {
  const theme = useTheme();
  const content = (
    <>
      {leading}
      <View style={styles.text}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {title}
        </Text>
        {subtitle && (
          <Text variant="small" color="textSecondary" numberOfLines={2}>
            {subtitle}
          </Text>
        )}
      </View>
      {typeof trailing === 'string' ? (
        <Text variant="small" color="textSecondary">
          {trailing}
        </Text>
      ) : (
        trailing
      )}
      {onPress && <Icon name="chevron_right" size={20} color="textFaint" />}
    </>
  );
  const style = [styles.row, divider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border }];

  return onPress ? (
    <PressableScale accessibilityRole="button" onPress={onPress} pressedScale={0.99} style={style}>
      {content}
    </PressableScale>
  ) : (
    <View style={style}>{content}</View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: 14, minHeight: 56 },
  text: { flex: 1, gap: 2 },
});
