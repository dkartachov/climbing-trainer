import { DURATIONS } from '@/data/goals';

import { storedSetting } from './stored-setting';

export const DEFAULT_MINUTES = 60;

/** The session length picked last time, remembered across launches. */
export const lastMinutes = storedSetting<number>('lastSessionMinutes', DEFAULT_MINUTES, (s) => {
  const n = Number(s);
  return DURATIONS.some((d) => d === n) ? n : null;
});
