import { getExercise } from '@/data/exercises';

import { parseLoad, stepLoad, suggestLoad } from './progression';

describe('suggestLoad', () => {
  const deadlifts = getExercise('deadlifts')!;
  const hangs = getExercise('max_hangs_half_crimp')!;

  it('ignores a weight that was never entered', () => {
    expect(suggestLoad(deadlifts, { loads: [0, 0, 0], doneSets: 3, plannedSets: 3 })).toBeUndefined();
    expect(suggestLoad(deadlifts, { loads: [60, 0], doneSets: 3, plannedSets: 3 })).toBe(62);
  });

  it('builds on bodyweight for an added weight of 0', () => {
    expect(suggestLoad(hangs, { loads: [0, 0, 0], doneSets: 3, plannedSets: 3 })).toBe(2);
  });
});

describe('typing and stepping a load', () => {
  it('parses what a phone keyboard gives', () => {
    expect(parseLoad('12,5', 'weight')).toBe(12.5);
    expect(parseLoad('+14 kg', 'added')).toBe(14);
    expect(parseLoad('-5', 'added')).toBe(-5);
    expect(parseLoad('', 'weight')).toBeNull();
    expect(parseLoad('0', 'weight')).toBeNull();
    expect(parseLoad('0', 'added')).toBe(0);
  });

  it('waits for text that is not a load yet', () => {
    expect(parseLoad('-', 'added')).toBeUndefined();
    expect(parseLoad('-5', 'weight')).toBeUndefined();
    expect(parseLoad('abc', 'weight')).toBeUndefined();
  });

  it('stops a weight held at not entered, but not an added weight', () => {
    expect(stepLoad(null, 1, 'weight')).toBe(1);
    expect(stepLoad(1, -1, 'weight')).toBeNull();
    expect(stepLoad(0, -1, 'added')).toBe(-1);
  });
});
