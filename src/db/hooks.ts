/** Live queries for screens: each re-runs when one of its tables changes. Undefined while loading. */
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { getGym, listGyms } from './gyms';
import { getProfile } from './profile';
import { getActiveSession, getSession, getSets, listDoneSessions, statsSince } from './sessions';
import { useDbQuery } from './use-db-query';

const GYM_TABLES = ['gyms', 'gym_equipment'];
const SESSION_TABLES = ['sessions', 'session_sets'];

export function useGyms() {
  return useDbQuery(listGyms, GYM_TABLES);
}

/** A gym, null once it's gone (e.g. just deleted). */
export function useGym(id: number | null) {
  const query = useCallback((db: SQLiteDatabase) => (id === null ? Promise.resolve(null) : getGym(db, id)), [id]);
  return useDbQuery(query, GYM_TABLES);
}

export function useProfile() {
  return useDbQuery(getProfile, ['profile']);
}

export function useSession(id: number) {
  const query = useCallback((db: SQLiteDatabase) => getSession(db, id), [id]);
  return useDbQuery(query, ['sessions']);
}

export function useSessionSets(id: number) {
  const query = useCallback((db: SQLiteDatabase) => getSets(db, id), [id]);
  return useDbQuery(query, ['session_sets']);
}

export function useActiveSession() {
  return useDbQuery(getActiveSession, ['sessions']);
}

export function useDoneSessions() {
  return useDbQuery(listDoneSessions, ['sessions']);
}

/** Sessions and minutes trained in the last 7 days. */
export function useWeekStats() {
  return useDbQuery(weekStats, SESSION_TABLES);
}

function weekStats(db: SQLiteDatabase) {
  return statsSince(db, new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());
}
