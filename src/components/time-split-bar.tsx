import { StyleSheet, View } from 'react-native';

import { BlockColors } from '@/constants/theme';
import type { BlockRole } from '@/data/types';
import { useTheme } from '@/hooks/use-theme';

type TimeSplitBarProps = {
  /** Each block's share of the time; any unit. */
  blocks: { role: BlockRole; seconds: number }[];
  /** Blocks before this index are drawn done; the rest greyed out. Leave out to color every block. */
  doneThrough?: number;
  height?: number;
  accessibilityLabel: string;
};

/** A bar split by block, colored by block role. */
export function TimeSplitBar({ blocks, doneThrough, height = 8, accessibilityLabel }: TimeSplitBarProps) {
  const theme = useTheme();
  return (
    <View style={[styles.bar, { height }]} accessible accessibilityLabel={accessibilityLabel}>
      {blocks.map((block, i) => (
        <View
          key={i}
          style={{
            flex: Math.max(block.seconds, 1),
            borderRadius: height / 2,
            backgroundColor: doneThrough === undefined || i < doneThrough ? BlockColors[block.role] : theme.border,
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', gap: 3 },
});
