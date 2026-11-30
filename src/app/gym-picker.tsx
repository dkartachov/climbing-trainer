import { router } from 'expo-router';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { Screen } from '@/components/screen';
import { summarizeEquipment } from '@/data/equipment';
import { useGyms } from '@/db/hooks';
import { resolveCurrentGym, setCurrentGymId, useCurrentGymId } from '@/lib/current-gym';
import { haptic } from '@/lib/haptics';

/** Chooses the gym to train at. */
export default function GymPickerScreen() {
  const gyms = useGyms();
  const current = resolveCurrentGym(gyms ?? [], useCurrentGymId());

  return (
    <Screen
      footer={
        <Button
          label="Add a gym"
          icon="add"
          variant="secondary"
          onPress={() => router.replace({ pathname: '/gym/[id]', params: { id: 'new' } })}
        />
      }>
      <Card flush>
        {gyms?.map((gym, i) => (
          <ListRow
            key={gym.id}
            title={gym.name}
            subtitle={summarizeEquipment(gym.equipment)}
            trailing={gym.id === current?.id ? <Icon name="check" color="tint" /> : undefined}
            divider={i < gyms.length - 1}
            onPress={() => {
              haptic.select();
              setCurrentGymId(gym.id);
              router.back();
            }}
          />
        ))}
      </Card>
    </Screen>
  );
}
