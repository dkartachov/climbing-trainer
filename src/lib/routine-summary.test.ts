import type { Routine } from './generator/types';
import { lengthNote } from './routine-summary';

const arc = (amount: number, minutes: number): Routine => ({
  goal: 'endurance',
  minutes,
  seed: 1,
  notes: [],
  blocks: [{ role: 'climbing', items: [{ exerciseId: 'arc', amount }] }],
});

it('says when a routine is clearly shorter or longer than asked', () => {
  expect(lengthNote(arc(30, 30))).toBeNull();
  expect(lengthNote(arc(28, 30))).toBeNull();
  expect(lengthNote(arc(30, 60))).toContain('About 30 of the 60 min');
  expect(lengthNote(arc(30, 20))).toContain('longer than the 20 min');
});
