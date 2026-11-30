/**
 * The gym the user trains at by default, remembered across launches. A gym that no longer exists
 * falls back to the first one, so screens should use `resolveCurrentGym`.
 */
import type { Gym } from '@/db/gyms';

import { storedSetting } from './stored-setting';

const setting = storedSetting<number | null>('currentGymId', null, (stored) => {
  const id = Number(stored);
  return Number.isInteger(id) && id > 0 ? id : null;
}, (value) => (value === null ? '' : String(value)));

export const getCurrentGymId = setting.get;
export const setCurrentGymId = setting.set;
export const useCurrentGymId = setting.use;

export function resolveCurrentGym(gyms: Gym[], id: number | null): Gym | null {
  return gyms.find((g) => g.id === id) ?? gyms[0] ?? null;
}
