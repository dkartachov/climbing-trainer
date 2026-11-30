import { EXERCISES, getExercise } from '@/data/exercises';
import { GYM_PRESETS, type GymEquipment } from '@/data/equipment';
import { DURATIONS } from '@/data/goals';
import { GOALS } from '@/data/types';

import {
  adjustItem,
  alternativesFor,
  generateRoutine,
  goalAvailability,
  isSuitable,
  removeItem,
  routineSeconds,
  suggestGoal,
  swapItem,
} from './generate';
import type { GenerateInput, TrainingProfile } from './types';

const fullGym = GYM_PRESETS.find((p) => p.key === 'full_gym')!.equipment;
const home = GYM_PRESETS.find((p) => p.key === 'home')!.equipment;

const advanced: TrainingProfile = {
  boulderIndex: 7,
  routeIndex: 14,
  boulderScale: 'v',
  routeScale: 'french',
  yearsClimbing: 6,
  yearsTraining: 2,
  bodyWeightKg: 72,
  goals: ['finger_strength', 'power_endurance'],
  avoid: [],
};

const beginner: TrainingProfile = {
  ...advanced,
  boulderIndex: 2,
  routeIndex: 6,
  yearsClimbing: 0.5,
  yearsTraining: 0,
};

function input(overrides: Partial<GenerateInput> = {}): GenerateInput {
  return { goal: 'finger_strength', minutes: 60, equipment: fullGym, profile: advanced, recent: [], seed: 1, ...overrides };
}

function ids(routine: ReturnType<typeof generateRoutine>) {
  return routine.blocks.flatMap((b) => b.items.map((i) => i.exerciseId));
}

describe('exercise library', () => {
  it('has unique ids, valid ranges and at least one source each', () => {
    const seen = new Set<string>();
    for (const e of EXERCISES) {
      expect(seen.has(e.id)).toBe(false);
      seen.add(e.id);
      expect(e.sources.length).toBeGreaterThan(0);
      const [min, max] = e.dose.kind === 'sets' ? e.dose.sets : e.dose.minutes;
      expect(min).toBeGreaterThan(0);
      expect(max).toBeGreaterThanOrEqual(min);
    }
  });
});

describe('generateRoutine', () => {
  it.each(GOALS.flatMap((goal) => DURATIONS.filter((d) => d >= 30).map((minutes) => [goal, minutes] as const)))(
    'fills %s in %i min at a full gym to within 15%% (5 min for short ones)',
    (goal, minutes) => {
      const tolerance = Math.max(minutes * 0.15, 5);
      for (let seed = 0; seed < 10; seed++) {
        const routine = generateRoutine(input({ goal, minutes, seed }));
        const actual = routineSeconds(routine) / 60;
        expect(actual).toBeGreaterThanOrEqual(minutes - tolerance);
        expect(actual).toBeLessThanOrEqual(minutes + tolerance);
        expect(routine.notes).toEqual([]);
      }
    }
  );

  it('keeps a 20 minute session short and still does main work', () => {
    const routine = generateRoutine(input({ minutes: 20 }));
    expect(routineSeconds(routine) / 60).toBeLessThanOrEqual(24);
    expect(routine.blocks.map((b) => b.role)).toContain('fingers');
  });

  it('starts with a warm-up and keeps blocks in fatigue order', () => {
    const routine = generateRoutine(input({ minutes: 90 }));
    expect(routine.blocks[0].role).toBe('warmup');
    expect(routine.blocks[0].items[0].exerciseId).toBe('wu_general');
    expect(routine.blocks.map((b) => b.role)).toEqual(['warmup', 'fingers', 'climbing', 'antagonist', 'cooldown']);
  });

  it('is the same for the same seed and varies with the seed', () => {
    expect(generateRoutine(input({ seed: 42 }))).toEqual(generateRoutine(input({ seed: 42 })));
    const variants = new Set(Array.from({ length: 10 }, (_, seed) => ids(generateRoutine(input({ seed }))).join()));
    expect(variants.size).toBeGreaterThan(1);
  });

  it('only uses equipment the gym has', () => {
    const routine = generateRoutine(input({ equipment: home, goal: 'strength_prehab' }));
    for (const id of ids(routine)) {
      const exercise = getExercise(id)!;
      const ok =
        exercise.equipment.length === 0 || exercise.equipment.some((option) => option.every((k) => home[k] !== undefined));
      expect(ok).toBe(true);
    }
  });

  it('never gives a beginner max hangs or campusing', () => {
    for (let seed = 0; seed < 20; seed++) {
      for (const goal of ['finger_strength', 'power'] as const) {
        const used = ids(generateRoutine(input({ profile: beginner, goal, seed })));
        expect(used).not.toContain('max_hangs_half_crimp');
        expect(used).not.toContain('campus_ladders');
      }
    }
  });

  it('leaves out exercises that strain an area to go easy on', () => {
    const profile = { ...advanced, avoid: ['fingers' as const] };
    for (let seed = 0; seed < 20; seed++) {
      for (const id of ids(generateRoutine(input({ profile, goal: 'power_endurance', seed })))) {
        const strain = getExercise(id)!.strain.fingers;
        expect(strain === undefined || strain === 'low').toBe(true);
      }
    }
  });

  it('notes a main block the gym has nothing for', () => {
    const routine = generateRoutine(input({ goal: 'power', equipment: { mat: [] } }));
    expect(routine.notes.length).toBeGreaterThan(0);
  });

  it('prefers exercises not done recently', () => {
    const counts = { recent: 0, fresh: 0 };
    for (let seed = 0; seed < 40; seed++) {
      const plain = generateRoutine(input({ seed }));
      const fingers = plain.blocks.find((b) => b.role === 'fingers')!.items[0].exerciseId;
      const varied = generateRoutine(input({ seed, recent: [[fingers], [fingers], [fingers]] }));
      const again = varied.blocks.find((b) => b.role === 'fingers')!.items[0].exerciseId;
      counts[again === fingers ? 'recent' : 'fresh']++;
    }
    expect(counts.fresh).toBeGreaterThan(counts.recent);
  });

  it('gives grade targets in the profile scale', () => {
    const routine = generateRoutine(input({ goal: 'power_endurance', seed: 3 }));
    const graded = routine.blocks.flatMap((b) => b.items).filter((i) => i.grade);
    expect(graded.length).toBeGreaterThan(0);
    const font = generateRoutine(input({ goal: 'power_endurance', seed: 3, profile: { ...advanced, boulderScale: 'font' } }));
    const fontGrades = font.blocks.flatMap((b) => b.items).flatMap((i) => (i.grade ? [i.grade] : []));
    expect(fontGrades.some((g) => /\d[ABC]/.test(g))).toBe(true);
  });
});

describe('goal availability and suggestion', () => {
  it('needs a wall or board for climbing-based goals', () => {
    const available = goalAvailability({ pullup_bar: [], bands: [] } satisfies GymEquipment, advanced);
    expect(available.endurance).toBe(false);
    expect(available.technique).toBe(false);
    expect(available.strength_prehab).toBe(true);
  });

  it('suggests the top goal, or the next one when the top one was just trained', () => {
    const available = goalAvailability(fullGym, advanced);
    expect(suggestGoal(advanced, available, null)).toBe('finger_strength');
    expect(suggestGoal(advanced, available, 'finger_strength')).toBe('power_endurance');
  });
});

describe('editing a routine', () => {
  const routine = generateRoutine(input());
  const fingers = routine.blocks.findIndex((b) => b.role === 'fingers');

  it('offers alternatives from the same block that are not already in the routine', () => {
    const alternatives = alternativesFor(routine, fingers, 0, fullGym, advanced);
    expect(alternatives.length).toBeGreaterThan(0);
    for (const e of alternatives) {
      expect(e.role).toBe('fingers');
      expect(ids(routine)).not.toContain(e.id);
    }
  });

  it('swaps an item for about the same time', () => {
    const [alternative] = alternativesFor(routine, fingers, 0, fullGym, advanced);
    const swapped = swapItem(routine, fingers, 0, alternative.id, advanced);
    expect(swapped.blocks[fingers].items[0].exerciseId).toBe(alternative.id);
    expect(Math.abs(routineSeconds(swapped) - routineSeconds(routine))).toBeLessThan(6 * 60);
  });

  it('removes an item and its empty block', () => {
    const removed = removeItem(routine, fingers, 0);
    expect(removed.blocks.map((b) => b.role)).not.toContain('fingers');
  });

  it('adjusts sets within the range', () => {
    const more = adjustItem(routine, fingers, 0, 100);
    const exercise = getExercise(more.blocks[fingers].items[0].exerciseId)!;
    const max = exercise.dose.kind === 'sets' ? exercise.dose.sets[1] : exercise.dose.minutes[1];
    expect(more.blocks[fingers].items[0].amount).toBe(max);
  });
});

describe('isSuitable', () => {
  it('gates campusing on experience and grade', () => {
    const campus = getExercise('campus_ladders')!;
    expect(isSuitable(campus, advanced)).toBe(true);
    expect(isSuitable(campus, { ...advanced, yearsTraining: 0 })).toBe(false);
    expect(isSuitable(campus, { ...advanced, boulderIndex: 5 })).toBe(false);
    expect(isSuitable(campus, { ...advanced, boulderIndex: null })).toBe(false);
  });

  it('drops assisted hangs for strong climbers', () => {
    expect(isSuitable(getExercise('assisted_hangs')!, advanced)).toBe(false);
    expect(isSuitable(getExercise('assisted_hangs')!, { ...beginner, yearsClimbing: 1.5, boulderIndex: 4 })).toBe(true);
  });
});
