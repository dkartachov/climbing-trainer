import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { ListRow } from '@/components/list-row';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { summarizeEquipment } from '@/data/equipment';
import { useGyms } from '@/db/hooks';
import { resolveCurrentGym, useCurrentGymId } from '@/lib/current-gym';

export default function GymsScreen() {
  const gyms = useGyms();
  const current = resolveCurrentGym(gyms ?? [], useCurrentGymId());
  const add = () => router.push({ pathname: '/gym/[id]', params: { id: 'new' } });

  return (
    <Screen tab title="Gyms" headerAction={<IconButton icon="add" label="Add gym" onPress={add} />}>
      {gyms?.length === 0 && (
        <Card style={styles.empty}>
          <Icon name="location_on" size={32} color="tint" />
          <Text variant="heading">Where do you train?</Text>
          <Text variant="small" color="textSecondary" style={styles.center}>
            Add your home setup or your local gym, with the equipment it has. Routines only use what&apos;s there.
          </Text>
          <Button label="Add a gym" icon="add" onPress={add} />
        </Card>
      )}
      {gyms && gyms.length > 0 && (
        <Card flush>
          {gyms.map((gym, i) => (
            <ListRow
              key={gym.id}
              title={gym.name}
              subtitle={summarizeEquipment(gym.equipment)}
              trailing={gym.id === current?.id ? <CurrentBadge /> : undefined}
              divider={i < gyms.length - 1}
              onPress={() => router.push({ pathname: '/gym/[id]', params: { id: gym.id } })}
            />
          ))}
        </Card>
      )}
    </Screen>
  );
}

function CurrentBadge() {
  return (
    <View accessibilityLabel="Current gym">
      <Text variant="caption" color="tint">
        Current
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.xxl },
  center: { textAlign: 'center' },
});
