import type { ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { Button } from './button';
import { Screen } from './screen';
import { Text } from './text';

/** Shown instead of a blank screen when something can't be loaded. */
export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    SplashScreen.hide();
  }, []);

  return (
    <Screen tab title="Something went wrong">
      <Text color="textSecondary">The app couldn’t load this. Your data is still on your phone.</Text>
      <Text variant="caption" color="textFaint">
        {error.message}
      </Text>
      <Button label="Try again" icon="refresh" onPress={() => void retry()} />
    </Screen>
  );
}
