import { useSQLiteContext } from 'expo-sqlite';
import { Alert } from 'react-native';

import { updateProfile } from '@/db/profile';
import { eraseAllData } from '@/db/reset';
import { attempt } from '@/lib/attempt';
import { setCurrentGymId } from '@/lib/current-gym';
import { isDevVariant } from '@/lib/dev-variant';
import { DEFAULT_MINUTES, lastMinutes } from '@/lib/last-minutes';
import { setThemePreference } from '@/lib/theme-preference';

import { Button } from './button';
import { Section } from './section';

/** Tools for testing, only in the development app. */
export function DevTools() {
  return isDevVariant ? <DevToolsSection /> : null;
}

function DevToolsSection() {
  const db = useSQLiteContext();

  // The tab layout goes to onboarding by itself once the profile isn't onboarded.
  const replay = () =>
    void attempt(() => updateProfile(db, (p) => ({ ...p, onboarded: false })), 'Couldn’t restart setup');

  const erase = () =>
    Alert.alert('Erase all data?', 'Deletes your profile, gyms, sessions and settings in this dev app, and starts over.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Erase',
        style: 'destructive',
        onPress: () =>
          void attempt(async () => {
            await eraseAllData(db);
            setCurrentGymId(null);
            lastMinutes.set(DEFAULT_MINUTES);
            setThemePreference('dark');
          }, 'Couldn’t erase the data'),
      },
    ]);

  return (
    <Section
      title="Developer"
      footnote="Only in the development app. Replay setup keeps your gyms and history; with a gym already saved it skips adding one.">
      <Button label="Replay setup" variant="secondary" icon="refresh" onPress={replay} />
      <Button label="Erase all data and start over" variant="danger" icon="delete" onPress={erase} />
    </Section>
  );
}
