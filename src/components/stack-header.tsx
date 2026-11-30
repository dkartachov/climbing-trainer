import type { NativeStackHeaderProps } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { IconButton } from './icon-button';
import { Text } from './text';

/**
 * Header for stack screens, drawn in React rather than natively so it follows a theme switch at
 * once on Android. A back (or close, for modals) button, the title, and the screen's `headerRight`.
 */
export function StackHeader({ back, options, navigation, route }: NativeStackHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const isModal = options.presentation === 'modal';
  const title = typeof options.title === 'string' ? options.title : route.name;
  const right = options.headerRight?.({ canGoBack: back !== undefined, tintColor: theme.text });

  return (
    <View style={[styles.header, { paddingTop: insets.top + Spacing.xs, backgroundColor: theme.background }]}>
      {back || isModal ? (
        <IconButton
          icon={isModal ? 'close' : 'arrow_back'}
          label={isModal ? 'Close' : 'Back'}
          variant="plain"
          onPress={navigation.goBack}
        />
      ) : (
        <View style={styles.placeholder} />
      )}
      <Text variant="bodyStrong" numberOfLines={1} accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.sm, paddingBottom: Spacing.xs, gap: Spacing.xs },
  placeholder: { width: 44, height: 44 },
  title: { flex: 1, textAlign: 'center' },
  right: { minWidth: 44, alignItems: 'flex-end' },
});
