import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { AvoidFields, ExperienceFields, GoalFields, GradeFields } from '@/components/profile-fields';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { listGyms } from '@/db/gyms';
import { useProfile } from '@/db/hooks';
import { saveProfile, type Profile } from '@/db/profile';
import { useTheme } from '@/hooks/use-theme';
import { attempt } from '@/lib/attempt';

const STEPS = ['welcome', 'climbing', 'goals'] as const;

/** First launch: a few questions about the climber, then their first gym. */
export default function OnboardingScreen() {
  const saved = useProfile();
  if (!saved) return null;
  return <Onboarding initial={saved} />;
}

function Onboarding({ initial }: { initial: Profile }) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState(initial);

  const next = async () => {
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }
    let hasGyms = false;
    const saved = await attempt(async () => {
      await saveProfile(db, { ...profile, onboarded: true });
      hasGyms = (await listGyms(db)).length > 0;
    });
    if (!saved) return;
    router.replace('/');
    if (!hasGyms) router.push({ pathname: '/gym/[id]', params: { id: 'new' } });
  };

  const footer = (
    <View style={styles.footer}>
      {step > 0 && <Button label="Back" variant="secondary" style={styles.flex} onPress={() => setStep(step - 1)} />}
      <Button
        label={step === STEPS.length - 1 ? 'Add my first gym' : step === 0 ? 'Get started' : 'Next'}
        size="large"
        style={styles.wide}
        onPress={next}
      />
    </View>
  );

  return (
    <Screen tab footer={footer} gap={Spacing.xxl}>
      <View style={styles.dots} accessibilityLabel={`Step ${step + 1} of ${STEPS.length}`}>
        {STEPS.map((s, i) => (
          <View key={s} style={[styles.dot, { backgroundColor: i <= step ? theme.tint : theme.border }]} />
        ))}
      </View>

      {STEPS[step] === 'welcome' && (
        <View style={styles.welcome}>
          <Icon name="landscape" size={48} color="tint" />
          <Text variant="title">Train smarter for climbing</Text>
          <Text color="textSecondary">
            Tell the app where you train and what you have there. Each session it builds a routine for the time you have,
            your goals and your level, following published climbing training research.
          </Text>
          <Text color="textSecondary">A few questions first. You can change everything later in Profile.</Text>
        </View>
      )}

      {STEPS[step] === 'climbing' && (
        <>
          <Text variant="title">Your climbing</Text>
          <GradeFields profile={profile} onChange={setProfile} />
          <ExperienceFields profile={profile} onChange={setProfile} />
        </>
      )}

      {STEPS[step] === 'goals' && (
        <>
          <Text variant="title">What to work on</Text>
          <GoalFields profile={profile} onChange={setProfile} />
          <AvoidFields profile={profile} onChange={setProfile} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wide: { flex: 2 },
  footer: { flexDirection: 'row', gap: Spacing.sm },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { flex: 1, height: 4, borderRadius: 2 },
  welcome: { gap: Spacing.lg, paddingTop: Spacing.xxl },
});
