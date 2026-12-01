/**
 * Builds a routine for a goal, a time budget, a gym's equipment and a climber. Pure: no database,
 * no React, and deterministic for a given seed, so "Regenerate" just means a new seed.
 *
 * 1. Filter the library to what the gym's equipment, the climber's experience and any areas to go
 *    easy on allow.
 * 2. Split the time between the goal's blocks (`goals.ts`), dropping optional blocks that don't fit
 *    or have nothing available.
 * 3. Fill each block: exercises marked `always`, then a weighted random pick favouring the goal and
 *    penalising what was done recently, sized set by set to fill the block's time.
 * 4. Top up any time left over (blocks at their maximum) on the main blocks, but never with more
 *    maximal finger or power work: such a session runs short instead.
 */
import { EXERCISES, getExercise } from '@/data/exercises';
import type { EquipmentKey, GymEquipment } from '@/data/equipment';
import { GOAL_TEMPLATES, type Slot } from '@/data/goals';
import { gradeRangeLabel } from '@/data/grades';
import { BLOCK_ROLE_LABELS, GOALS, type BlockRole, type Exercise, type GoalKey } from '@/data/types';

import { amountForSeconds, amountRange, doseSeconds } from './dose';
import { createRng, weightedIndex, type Rng } from './rng';
import type { GenerateInput, Routine, RoutineBlock, RoutineItem, TrainingProfile } from './types';

const BOULDER_WALLS: readonly EquipmentKey[] = ['bouldering_wall', 'spray_wall', 'standard_board'];
const ROPE_WALLS: readonly EquipmentKey[] = ['top_rope', 'auto_belay', 'lead_wall', 'treadwall'];

/** Weight for a goal an exercise doesn't list. */
const BASE_GOAL_WEIGHT = 0.15;
/** Each appearance in the last few sessions multiplies an exercise's weight by this. */
const RECENT_PENALTY = 0.55;
const RECENT_SESSIONS = 3;
/** Time left unfilled before the generator adds another exercise to a main block. */
const TOP_UP_SECONDS = 5 * 60;

export function hasEquipment(exercise: Exercise, equipment: GymEquipment): boolean {
  if (exercise.equipment.length === 0) return true;
  return exercise.equipment.some((option) => option.every((key) => equipment[key] !== undefined));
}

/** Whether the climber is experienced enough and has no flagged area the exercise strains. */
export function isSuitable(exercise: Exercise, profile: TrainingProfile): boolean {
  const { requires, maxBoulderIndex } = exercise;
  if (requires?.yearsClimbing !== undefined && profile.yearsClimbing < requires.yearsClimbing) return false;
  if (requires?.yearsTraining !== undefined && profile.yearsTraining < requires.yearsTraining) return false;
  if (requires?.boulderIndex !== undefined && (profile.boulderIndex ?? -Infinity) < requires.boulderIndex) {
    return false;
  }
  if (maxBoulderIndex !== undefined && profile.boulderIndex !== null && profile.boulderIndex > maxBoulderIndex) {
    return false;
  }
  return profile.avoid.every((area) => {
    const strain = exercise.strain[area];
    return strain === undefined || strain === 'low';
  });
}

export function eligibleExercises(equipment: GymEquipment, profile: TrainingProfile): Exercise[] {
  return EXERCISES.filter((e) => hasEquipment(e, equipment) && isSuitable(e, profile));
}

/** Why a goal isn't possible: the gym lacks equipment, or the climber's level or "go easy on" areas rule it out. */
export type GoalBlocker = 'equipment' | 'experience' | 'avoid';

/** What stops each goal, or null when it's possible: a goal needs something for each of its main blocks. */
export function goalBlockers(equipment: GymEquipment, profile: TrainingProfile): Record<GoalKey, GoalBlocker | null> {
  const here = EXERCISES.filter((e) => hasEquipment(e, equipment));
  const fitProfile: TrainingProfile = { ...profile, avoid: [] };

  const blockerFor = (role: BlockRole): GoalBlocker | null => {
    const inRole = here.filter((e) => e.role === role);
    if (inRole.some((e) => isSuitable(e, profile))) return null;
    if (inRole.length === 0) return 'equipment';
    return inRole.some((e) => isSuitable(e, fitProfile)) ? 'avoid' : 'experience';
  };

  const result = {} as Record<GoalKey, GoalBlocker | null>;
  for (const goal of GOALS) {
    const blockers = GOAL_TEMPLATES[goal].slots
      .filter((slot) => !slot.optional && slot.role !== 'warmup')
      .map((slot) => blockerFor(slot.role));
    result[goal] = (['equipment', 'experience', 'avoid'] as const).find((b) => blockers.includes(b)) ?? null;
  }
  return result;
}

/** Which goals this gym and climber can do. */
export function goalAvailability(equipment: GymEquipment, profile: TrainingProfile): Record<GoalKey, boolean> {
  const blockers = goalBlockers(equipment, profile);
  return Object.fromEntries(GOALS.map((goal) => [goal, blockers[goal] === null])) as Record<GoalKey, boolean>;
}

/**
 * The goal to suggest: the highest-ranked available one not trained in the last session, or null
 * when none is available.
 */
export function suggestGoal(
  profile: TrainingProfile,
  available: Record<GoalKey, boolean>,
  lastGoal: GoalKey | null
): GoalKey | null {
  const ranked = [...profile.goals, ...GOALS.filter((g) => !profile.goals.includes(g))].filter((g) => available[g]);
  return ranked.find((g) => g !== lastGoal) ?? ranked[0] ?? null;
}

function weightFor(exercise: Exercise, goal: GoalKey, recent: string[][]) {
  const affinity = exercise.goals[goal] ?? BASE_GOAL_WEIGHT;
  const times = recent.slice(0, RECENT_SESSIONS).filter((ids) => ids.includes(exercise.id)).length;
  return Math.max(0.01, affinity) * RECENT_PENALTY ** times;
}

/** The grade to aim for: on boulders when the gym has them, otherwise on routes for exercises that work on both. */
function gradeFor(exercise: Exercise, profile: TrainingProfile, equipment: GymEquipment): string | undefined {
  if (!exercise.grade) return undefined;
  const onRoutes =
    exercise.routeOffset !== undefined &&
    ROPE_WALLS.some((wall) => equipment[wall] !== undefined) &&
    (profile.boulderIndex === null || !BOULDER_WALLS.some((wall) => equipment[wall] !== undefined));
  const { discipline, offset } =
    onRoutes && exercise.routeOffset ? { discipline: 'route' as const, offset: exercise.routeOffset } : exercise.grade;
  const max = discipline === 'boulder' ? profile.boulderIndex : profile.routeIndex;
  if (max === null) return undefined;
  const scale = discipline === 'boulder' ? profile.boulderScale : profile.routeScale;
  const floor = discipline === 'boulder' ? -1 : 0;
  return gradeRangeLabel(discipline, scale, Math.max(floor, max + offset[0]), Math.max(floor, max + offset[1]));
}

/** Maximal finger work (max hangs, campusing, limit bouldering): at most one such exercise in a block. */
export function isMaximalForFingers(exercise: Exercise): boolean {
  return exercise.strain.fingers === 'high';
}

/** Blocks that never get more exercises than their template says, however much time is left. */
const CAPPED_ROLES: readonly BlockRole[] = ['fingers', 'power'];

/** Blocks of hard work, where an exercise must actually serve the goal (no max hangs in an endurance session). */
const FOCUSED_ROLES: readonly BlockRole[] = ['fingers', 'power', 'climbing', 'strength'];
const MIN_FOCUSED_AFFINITY = 0.3;

function candidatesFor(role: BlockRole, eligible: Exercise[], goal: GoalKey) {
  const inRole = eligible.filter((e) => e.role === role);
  if (!FOCUSED_ROLES.includes(role)) return inRole;
  const relevant = inRole.filter((e) => (e.goals[goal] ?? 0) >= MIN_FOCUSED_AFFINITY);
  return relevant.length > 0 ? relevant : inRole;
}

export function makeItem(
  exercise: Exercise,
  amount: number,
  profile: TrainingProfile,
  equipment: GymEquipment
): RoutineItem {
  const grade = gradeFor(exercise, profile, equipment);
  return grade ? { exerciseId: exercise.id, amount, grade } : { exerciseId: exercise.id, amount };
}

/** Minutes for each slot, after dropping optional slots that don't fit. */
function allocate(slots: Slot[], totalMinutes: number): number[] {
  let kept = slots.map((_, i) => i);

  const shares = () => {
    const sum = kept.reduce((s, i) => s + slots[i].share, 0);
    return kept.map((i) => (slots[i].share / sum) * totalMinutes);
  };

  // Drop optional blocks, last first, while any of them gets less than its minimum.
  for (;;) {
    const minutes = shares();
    const tooSmall = kept
      .map((slotIndex, k) => ({ slotIndex, minutes: minutes[k] }))
      .filter(({ slotIndex, minutes }) => slots[slotIndex].optional && minutes < slots[slotIndex].min);
    if (tooSmall.length === 0) break;
    const drop = tooSmall[tooSmall.length - 1].slotIndex;
    kept = kept.filter((i) => i !== drop);
  }

  // Clamp to each block's min and max, handing the difference to blocks with room.
  const result = new Map<number, number>();
  let free = [...kept];
  let remaining = totalMinutes;
  for (let pass = 0; pass < slots.length && free.length > 0; pass++) {
    const sum = free.reduce((s, i) => s + slots[i].share, 0);
    const clamped: number[] = [];
    for (const i of free) {
      const want = (slots[i].share / sum) * remaining;
      const { min, max = Infinity } = slots[i];
      if (want < min || want > max) clamped.push(i);
      result.set(i, Math.min(max, Math.max(min, want)));
    }
    if (clamped.length === 0) break;
    for (const i of clamped) remaining -= result.get(i)!;
    free = free.filter((i) => !clamped.includes(i));
  }

  // Too short for every minimum: shrink proportionally.
  const sum = kept.reduce((s, i) => s + result.get(i)!, 0);
  const scale = sum > totalMinutes ? totalMinutes / sum : 1;
  return slots.map((_, i) => (kept.includes(i) ? result.get(i)! * scale : 0));
}

function sortItems(items: { exercise: Exercise; amount: number }[]) {
  return items.sort(
    (a, b) => (a.exercise.order ?? 50) - (b.exercise.order ?? 50) || b.exercise.intensity - a.exercise.intensity
  );
}

/** Fills one block's time with up to `slot.items` exercises from `candidates`. */
function fillSlot(slot: Slot, seconds: number, candidates: Exercise[], input: GenerateInput, rng: Rng) {
  const chosen: { exercise: Exercise; amount: number }[] = [];
  const minSeconds = (e: Exercise) => doseSeconds(e.dose, amountRange(e.dose)[0]);
  let used = 0;

  for (const exercise of candidates.filter((e) => e.always)) {
    if (chosen.length >= slot.items) break;
    chosen.push({ exercise, amount: amountRange(exercise.dose)[0] });
    used += minSeconds(exercise);
  }

  const pool = candidates.filter((e) => !e.always);
  while (chosen.length < slot.items && pool.length > 0) {
    // Only exercises whose minimum still fits. If none does and the block is empty, the shortest
    // one, so a short block isn't left empty.
    const maximalTaken = chosen.some((c) => isMaximalForFingers(c.exercise));
    let fits = pool.filter((e) => used + minSeconds(e) <= seconds && !(maximalTaken && isMaximalForFingers(e)));
    if (fits.length === 0 && chosen.length === 0) {
      const shortest = Math.min(...pool.map(minSeconds));
      fits = pool.filter((e) => minSeconds(e) === shortest);
    }
    if (fits.length === 0) break;
    const picked = fits[weightedIndex(fits.map((e) => weightFor(e, input.goal, input.recent)), rng)];
    pool.splice(pool.indexOf(picked), 1);
    chosen.push({ exercise: picked, amount: amountRange(picked.dose)[0] });
    used += minSeconds(picked);
  }

  growToFit(chosen, seconds);
  return sortItems(chosen);
}

/** Adds a set or a minute at a time, round-robin, while it fits in `seconds`. */
function growToFit(items: { exercise: Exercise; amount: number }[], seconds: number) {
  const total = () => items.reduce((s, it) => s + doseSeconds(it.exercise.dose, it.amount), 0);
  let grew = true;
  while (grew) {
    grew = false;
    for (const item of items) {
      const [, max] = amountRange(item.exercise.dose);
      if (item.amount >= max) continue;
      const extra = doseSeconds(item.exercise.dose, item.amount + 1) - doseSeconds(item.exercise.dose, item.amount);
      // Allow going over by up to half a step (2 min at most), so a set that nearly fits still gets added.
      if (total() + Math.max(extra / 2, extra - 120) <= seconds) {
        item.amount++;
        grew = true;
      }
    }
  }
}

export function routineSeconds(routine: Pick<Routine, 'blocks'>): number {
  return routine.blocks.reduce(
    (sum, block) =>
      sum +
      block.items.reduce((s, item) => {
        const exercise = getExercise(item.exerciseId);
        return s + (exercise ? doseSeconds(exercise.dose, item.amount) : 0);
      }, 0),
    0
  );
}

export function generateRoutine(input: GenerateInput): Routine {
  const rng = createRng(input.seed);
  const template = GOAL_TEMPLATES[input.goal];
  const eligible = eligibleExercises(input.equipment, input.profile);
  const notes: string[] = [];

  const slots = template.slots.filter((slot) => {
    const any = eligible.some((e) => e.role === slot.role);
    if (!any && !slot.optional) {
      notes.push(`Nothing at this gym fits the ${BLOCK_ROLE_LABELS[slot.role].toLowerCase()} block.`);
    }
    return any;
  });
  const minutes = allocate(slots, input.minutes);

  const filled = slots.map((slot, i) => ({
    slot,
    items:
      minutes[i] > 0
        ? fillSlot(
            slot,
            minutes[i] * 60,
            candidatesFor(slot.role, eligible, input.goal),
            input,
            rng
          )
        : [],
  }));

  // Top up time left over by blocks at their maximum, main work first, then warm-up and cool-down.
  const target = input.minutes * 60;
  const total = () => filled.reduce((s, f) => s + f.items.reduce((t, it) => t + doseSeconds(it.exercise.dose, it.amount), 0), 0);
  const main = filled.filter((f) => f.slot.role !== 'warmup' && f.slot.role !== 'cooldown');
  if (target - total() > 60) {
    const mainItems = main.flatMap((f) => f.items);
    growToFit(mainItems, mainItems.reduce((s, it) => s + doseSeconds(it.exercise.dose, it.amount), 0) + target - total());
  }
  // Still short (every exercise at its maximum): add more exercises to the main blocks in turn.
  for (let round = 0; target - total() > TOP_UP_SECONDS && round < 6; round++) {
    let added = false;
    for (const f of main) {
      if (target - total() <= TOP_UP_SECONDS) break;
      const taken = new Set(filled.flatMap((x) => x.items.map((it) => it.exercise.id)));
      if (CAPPED_ROLES.includes(f.slot.role) && f.items.length >= f.slot.items) continue;
      const pool = candidatesFor(f.slot.role, eligible, input.goal).filter(
        (e) =>
          !taken.has(e.id) &&
          !isMaximalForFingers(e) &&
          doseSeconds(e.dose, amountRange(e.dose)[0]) <= target - total()
      );
      if (pool.length === 0) continue;
      const picked = pool[weightedIndex(pool.map((e) => weightFor(e, input.goal, input.recent)), rng)];
      const item = { exercise: picked, amount: amountRange(picked.dose)[0] };
      f.items.push(item);
      growToFit([item], doseSeconds(picked.dose, item.amount) + target - total());
      sortItems(f.items);
      added = true;
    }
    if (!added) break;
  }
  if (target - total() > 60) growToFit(filled.flatMap((f) => f.items), target);

  const blocks: RoutineBlock[] = filled
    .filter((f) => f.items.length > 0)
    .map((f) => ({
      role: f.slot.role,
      items: f.items.map(({ exercise, amount }) => makeItem(exercise, amount, input.profile, input.equipment)),
    }));

  return { goal: input.goal, minutes: input.minutes, seed: input.seed, blocks, notes };
}

/** Other exercises that could take an item's place: same block, available, not already in the routine. */
export function alternativesFor(
  routine: Routine,
  blockIndex: number,
  itemIndex: number,
  equipment: GymEquipment,
  profile: TrainingProfile
): Exercise[] {
  const block = routine.blocks[blockIndex];
  const current = block?.items[itemIndex];
  if (!current) return [];
  const inRoutine = new Set(routine.blocks.flatMap((b) => b.items.map((i) => i.exerciseId)));
  const maximalTaken = block.items.some((item, i) => {
    const exercise = getExercise(item.exerciseId);
    return i !== itemIndex && exercise !== undefined && isMaximalForFingers(exercise);
  });
  return eligibleExercises(equipment, profile)
    .filter((e) => e.role === block.role && !inRoutine.has(e.id) && !(maximalTaken && isMaximalForFingers(e)))
    .sort((a, b) => (b.goals[routine.goal] ?? BASE_GOAL_WEIGHT) - (a.goals[routine.goal] ?? BASE_GOAL_WEIGHT));
}

/** Replaces an item with another exercise, sized to take about the same time. */
export function swapItem(
  routine: Routine,
  blockIndex: number,
  itemIndex: number,
  exerciseId: string,
  profile: TrainingProfile,
  equipment: GymEquipment
): Routine {
  const replacement = getExercise(exerciseId);
  const old = routine.blocks[blockIndex]?.items[itemIndex];
  const oldExercise = old && getExercise(old.exerciseId);
  if (!replacement || !old || !oldExercise) return routine;
  const seconds = doseSeconds(oldExercise.dose, old.amount);
  const item = makeItem(replacement, amountForSeconds(replacement.dose, seconds), profile, equipment);
  return {
    ...routine,
    blocks: routine.blocks.map((block, b) =>
      b === blockIndex ? { ...block, items: block.items.map((it, i) => (i === itemIndex ? item : it)) } : block
    ),
  };
}

/** Removes an item, and its block when it was the last one. */
export function removeItem(routine: Routine, blockIndex: number, itemIndex: number): Routine {
  return {
    ...routine,
    blocks: routine.blocks
      .map((block, b) => (b === blockIndex ? { ...block, items: block.items.filter((_, i) => i !== itemIndex) } : block))
      .filter((block) => block.items.length > 0),
  };
}

/** Changes an item's sets or minutes by `delta`, within the exercise's range. */
export function adjustItem(routine: Routine, blockIndex: number, itemIndex: number, delta: number): Routine {
  return {
    ...routine,
    blocks: routine.blocks.map((block, b) =>
      b !== blockIndex
        ? block
        : {
            ...block,
            items: block.items.map((item, i) => {
              const exercise = getExercise(item.exerciseId);
              if (i !== itemIndex || !exercise) return item;
              const [min, max] = amountRange(exercise.dose);
              return { ...item, amount: Math.min(max, Math.max(min, item.amount + delta)) };
            }),
          }
    ),
  };
}
