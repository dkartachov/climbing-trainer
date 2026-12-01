import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { DevVariantLabel } from '@/components/dev-variant-label';
import { ErrorScreen } from '@/components/error-screen';
import { StackHeader } from '@/components/stack-header';
import { Colors, FONT_FACES } from '@/constants/theme';
import { DATABASE_NAME, migrateDbIfNeeded } from '@/db/schema';
import { applySavedThemePreference, useColorScheme } from '@/lib/theme-preference';

export { ErrorScreen as ErrorBoundary };

applySavedThemePreference();

// Kept up until the fonts load, so text doesn't flash in the system font.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // On error the text falls back to the system font rather than blocking the app.
  const [fontsLoaded, fontError] = useFonts(FONT_FACES);
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded}>
        <RootNavigator />
      </SQLiteProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Apart from the provider because `SQLiteProvider` ignores new `children` when re-rendered, so
 * anything that can change after launch (the theme) has to be read in here, below it.
 */
function RootNavigator() {
  const scheme = useColorScheme();
  const colors = Colors[scheme];
  const baseTheme = scheme === 'dark' ? DarkTheme : DefaultTheme;

  const navigationTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: colors.tint,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ header: (props) => <StackHeader {...props} /> }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="gym/[id]" options={{ title: 'Gym' }} />
        <Stack.Screen name="gym-picker" options={{ title: 'Train at', presentation: 'modal' }} />
        <Stack.Screen name="session/new" options={{ title: 'New session', presentation: 'modal' }} />
        <Stack.Screen name="session/preview" options={{ title: 'Your routine' }} />
        <Stack.Screen name="session/swap" options={{ title: 'Swap exercise', presentation: 'modal' }} />
        <Stack.Screen name="session/run" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="session/finish" options={{ title: 'Finish session', presentation: 'modal' }} />
        <Stack.Screen name="history/[id]" options={{ title: 'Session' }} />
        <Stack.Screen name="exercise/[id]" options={{ title: 'Exercise', presentation: 'modal' }} />
      </Stack>
      <DevVariantLabel />
    </ThemeProvider>
  );
}
