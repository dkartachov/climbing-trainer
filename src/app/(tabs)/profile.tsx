import * as Application from 'expo-application';
import { useSQLiteContext } from 'expo-sqlite';
import { StyleSheet, View } from 'react-native';

import { Chip } from '@/components/chip';
import { AvoidFields, ExperienceFields, GoalFields, GradeFields } from '@/components/profile-fields';
import { Screen } from '@/components/screen';
import { Section } from '@/components/section';
import { Text } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { useProfile } from '@/db/hooks';
import { saveProfile, type Profile } from '@/db/profile';
import { setThemePreference, THEME_PREFERENCES, THEME_PREFERENCE_LABELS, useThemePreference } from '@/lib/theme-preference';

/** The climber's profile, saved as it changes, and app settings. */
export default function ProfileScreen() {
  const db = useSQLiteContext();
  const profile = useProfile();
  const theme = useThemePreference();

  if (!profile) return null;
  const change = (next: Profile) => saveProfile(db, next);

  return (
    <Screen tab title="Profile" gap={Spacing.xxl}>
      <GradeFields profile={profile} onChange={change} />
      <ExperienceFields profile={profile} onChange={change} />
      <GoalFields profile={profile} onChange={change} />
      <AvoidFields profile={profile} onChange={change} />
      <Section title="Appearance">
        <View style={styles.row}>
          {THEME_PREFERENCES.map((p) => (
            <Chip key={p} label={THEME_PREFERENCE_LABELS[p]} selected={theme === p} onPress={() => setThemePreference(p)} />
          ))}
        </View>
      </Section>
      <Section title="About">
        <Text variant="small" color="textSecondary">
          Exercises follow published training research and coaching (Lattice Training, López-Rivera, Hörst, Anderson and
          others); each exercise lists its sources. Your data stays on this phone.
        </Text>
        <Text variant="caption" color="textFaint">
          Version {Application.nativeApplicationVersion ?? 'dev'}
        </Text>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.sm },
});
