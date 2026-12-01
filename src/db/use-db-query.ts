import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { onTablesChanged, type Table } from './write';

/**
 * Runs `query` and re-runs it whenever one of `tables` is written to (see `write.ts`), so every
 * screen reading a table stays in sync with writes made elsewhere.
 *
 * Also re-runs when the app comes back to the foreground, since a query can depend on today's
 * date and the app may have been in the background overnight.
 *
 * `query` must keep its identity across renders unless its inputs change: a module-level function,
 * or one from `useCallback` (see `hooks.ts`).
 *
 * If there's nothing to show because the query failed, the error goes to the error boundary.
 */
export function useDbQuery<T>(query: (db: SQLiteDatabase) => Promise<T>, tables: readonly Table[]) {
  const db = useSQLiteContext();
  const [state, setState] = useState<{ data?: T; error?: unknown }>({});
  const tablesKey = tables.join(',');

  useEffect(() => {
    let cancelled = false;
    let started = 0;
    let applied = 0;
    const watched = new Set(tablesKey.split(','));

    const run = () => {
      const order = ++started;
      // Reads can finish out of order: one that started before the last one shown is outdated.
      const isOutdated = () => cancelled || order < applied;
      query(db).then(
        (data) => {
          if (isOutdated()) return;
          applied = order;
          setState({ data });
        },
        (error) => {
          console.error(error);
          if (!isOutdated()) setState((current) => ({ ...current, error }));
        }
      );
    };

    run();
    const unsubscribe = onTablesChanged((changed) => {
      if (changed.some((table) => watched.has(table))) run();
    });
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') run();
    });

    return () => {
      cancelled = true;
      unsubscribe();
      appState.remove();
    };
  }, [db, query, tablesKey]);

  if (state.error !== undefined && state.data === undefined) throw state.error;
  return state.data;
}
