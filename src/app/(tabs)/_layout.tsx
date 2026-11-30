import { Redirect } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';

import { useProfile } from '@/db/hooks';
import { useTheme } from '@/hooks/use-theme';

/** Train | Gyms | History | Profile. Train is the `index` route, so the app opens on it. */
export default function TabLayout() {
  const theme = useTheme();
  const profile = useProfile();

  if (profile && !profile.onboarded) return <Redirect href="/onboarding" />;

  return (
    <NativeTabs
      tintColor={theme.tint}
      backgroundColor={theme.background}
      indicatorColor={theme.tintSoft}
      rippleColor={`${theme.tint}26`}
      labelStyle={{ selected: { color: theme.tint } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Train</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="figure.climbing" md="landscape" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="gyms">
        <NativeTabs.Trigger.Label>Gyms</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="building.2" md="location_on" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="history">
        <NativeTabs.Trigger.Label>History</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="clock" md="history" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="person" md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
