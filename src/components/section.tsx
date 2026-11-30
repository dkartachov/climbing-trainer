import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { Text } from './text';

type SectionProps = {
  title: string;
  /** Small text on the right of the title, e.g. "2 of 4". */
  aside?: string;
  /** Under the content, in small grey text. */
  footnote?: string;
  children: ReactNode;
};

export function Section({ title, aside, footnote, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text variant="heading" accessibilityRole="header">
          {title}
        </Text>
        {aside && (
          <Text variant="small" color="textSecondary">
            {aside}
          </Text>
        )}
      </View>
      {children}
      {footnote && (
        <Text variant="caption" color="textSecondary">
          {footnote}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
});
