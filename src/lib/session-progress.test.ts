import type { SessionSet } from '@/db/sessions';

import type { Routine } from './generator/types';
import { currentItem, finishedBlocks, isItemFinished, isItemSkipped } from './session-progress';

const routine: Routine = {
  goal: 'finger_strength',
  minutes: 30,
  seed: 1,
  notes: [],
  blocks: [
    { role: 'warmup', items: [{ exerciseId: 'wu_general', amount: 5 }] },
    { role: 'fingers', items: [{ exerciseId: 'max_hangs_half_crimp', amount: 3 }] },
  ],
};

const set = (blockIndex: number, itemIndex: number, setIndex: number, done = true): SessionSet => ({
  blockIndex,
  itemIndex,
  setIndex,
  exerciseId: '',
  done,
  loadKg: null,
});

describe('session progress', () => {
  it('treats a timed item as one set and a sets item as its amount', () => {
    expect(currentItem(routine, [])).toEqual({ blockIndex: 0, itemIndex: 0 });
    const sets = [set(0, 0, 0), set(1, 0, 0), set(1, 0, 1)];
    expect(isItemFinished(routine, sets, 0, 0)).toBe(true);
    expect(isItemFinished(routine, sets, 1, 0)).toBe(false);
    expect(currentItem(routine, sets)).toEqual({ blockIndex: 1, itemIndex: 0 });
    expect(finishedBlocks(routine, sets)).toBe(1);
    expect(currentItem(routine, [...sets, set(1, 0, 2)])).toBeNull();
  });

  it('knows a skipped item', () => {
    const sets = [set(0, 0, 0, false)];
    expect(isItemSkipped(routine, sets, 0, 0)).toBe(true);
    expect(isItemSkipped(routine, [set(0, 0, 0)], 0, 0)).toBe(false);
  });
});
