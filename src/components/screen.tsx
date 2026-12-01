import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomTabInset, Spacing } from '@/constants/theme';
import { useKeyboardOverlap } from '@/hooks/use-keyboard-overlap';
import { useTheme } from '@/hooks/use-theme';

import { ScrollView } from './scroll-view';
import { Text } from './text';

type ScreenProps = {
  /** Large title at the top of the content. Leave out for screens whose header shows the title. */
  title?: string;
  /** Small uppercase line above the title, e.g. today's date. */
  eyebrow?: string;
  /** Next to the title, e.g. an add button. */
  headerAction?: ReactNode;
  /** Pinned under the scrolling content, e.g. the main button. */
  footer?: ReactNode;
  /** Tab screens leave room for the tab bar and the status bar. */
  tab?: boolean;
  gap?: number;
  children: ReactNode;
};

/** A scrolling screen with the app's side padding, an optional large title and a pinned footer. */
export function Screen({ title, eyebrow, headerAction, footer, tab = false, gap = Spacing.xl, children }: ScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { ref, overlap } = useKeyboardOverlap();

  return (
    <View
      ref={ref}
      collapsable={false}
      style={[styles.root, { backgroundColor: theme.background, paddingBottom: overlap }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          gap,
          flexGrow: 1,
          paddingTop: tab ? insets.top + Spacing.xl : Spacing.sm,
          paddingBottom: (tab ? BottomTabInset : 0) + (footer ? Spacing.lg : insets.bottom + Spacing.xxl),
          paddingHorizontal: Spacing.screen,
        }}>
        {(title || eyebrow) && (
          <View style={styles.titleRow}>
            <View style={styles.titleText}>
              {eyebrow && (
                <Text variant="eyebrow" color="textSecondary">
                  {eyebrow}
                </Text>
              )}
              {title && (
                <Text variant="title" accessibilityRole="header">
                  {title}
                </Text>
              )}
            </View>
            {headerAction}
          </View>
        )}
        {children}
      </ScrollView>
      {footer && (
        <View
          style={[
            styles.footer,
            { paddingBottom: (overlap > 0 ? 0 : insets.bottom) + Spacing.lg, borderTopColor: theme.border, backgroundColor: theme.background },
          ]}>
          {footer}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: Spacing.md },
  titleText: { flex: 1, gap: Spacing.xs },
  footer: {
    paddingHorizontal: Spacing.screen,
    paddingTop: Spacing.md,
    gap: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
