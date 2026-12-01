import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { getExercise } from '@/data/exercises';
import { useGym, useProfile, useSession } from '@/db/hooks';
import { toTrainingProfile } from '@/db/profile';
import { withLoadSuggestions } from '@/db/routines';
import { updatePlan } from '@/db/sessions';
import { attempt } from '@/lib/attempt';
import { describeDose, amountForSeconds, itemSeconds } from '@/lib/generator/dose';
import { alternativesFor, swapItem } from '@/lib/generator/generate';
import { haptic } from '@/lib/haptics';

/** Other exercises for the same block that the gym and climber allow. */
export default function SwapScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id: string; block: string; item: string }>();
  const id = Number(params.id);
  const blockIndex = Number(params.block);
  const itemIndex = Number(params.item);
  const session = useSession(id);
  const gym = useGym(session?.gymId ?? null);
  const profile = useProfile();

  if (!session || !gym || !profile) return null;
  const training = toTrainingProfile(profile);
  const current = session.plan.blocks[blockIndex]?.items[itemIndex];
  const currentExercise = current && getExercise(current.exerciseId);
  if (!current || !currentExercise) return null;
  const seconds = itemSeconds(currentExercise, current.amount);
  const alternatives = alternativesFor(session.plan, blockIndex, itemIndex, gym.equipment, training);

  return (
    <Screen title={`Instead of ${currentExercise.name.toLowerCase()}`}>
      {alternatives.length === 0 ? (
        <Text color="textSecondary">Nothing else at {gym.name} fits this block.</Text>
      ) : (
        <Card flush>
          {alternatives.map((exercise, i) => (
            <ListRow
              key={exercise.id}
              title={exercise.name}
              subtitle={describeDose(exercise.dose, amountForSeconds(exercise.dose, seconds))}
              divider={i < alternatives.length - 1}
              onPress={async () => {
                haptic.select();
                const swapped = await attempt(() =>
                  updatePlan(db, id, (plan) =>
                    withLoadSuggestions(db, swapItem(plan, blockIndex, itemIndex, exercise.id, training, gym.equipment))
                  )
                );
                if (swapped) router.back();
              }}
            />
          ))}
        </Card>
      )}
    </Screen>
  );
}
