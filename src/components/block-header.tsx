import { StyleSheet, View } from 'react-native';

import { BlockColors } from '@/constants/theme';
import { BLOCK_ROLE_LABELS, type BlockRole } from '@/data/types';

import { Text } from './text';

/** "FINGERS · 15 min", in the block's color. */
export function BlockHeader({ role, minutes }: { role: BlockRole; minutes?: number }) {
  return (
    <View style={styles.header}>
      <Text variant="eyebrow" style={{ color: BlockColors[role] }}>
        {BLOCK_ROLE_LABELS[role]}
      </Text>
      {minutes !== undefined && (
        <Text variant="eyebrow" color="textSecondary">
          {minutes} min
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between' },
});
