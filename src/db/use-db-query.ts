import { addDatabaseChangeListener, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Runs `query` and re-runs it whenever one of `tables` changes, so every screen reading
 * a table stays in sync with writes made elsewhere (e.g. a price change updates the
 * Overview totals). Requires `enableChangeListener` on the provider.
 *
 * Also re-runs when the app comes back to the foreground, since a query can depend on today's
 * date and the app may have been in the background overnight.
 *
 * `query` must keep its identity across renders unless its inputs change: a module-level function,
 * or one from `useCallback` (see `hooks.ts`).
 */
export function useDbQuery<T>(query: (db: SQLiteDatabase) => Promise<T>, tables: string[]) {
  const db = useSQLiteContext();
  const [data, setData] = useState<T>();
  const tablesKey = tables.join(',');

  useEffect(() => {
    let cancelled = false;
    const watched = new Set(tablesKey.split(','));

    const run = () => {
      query(db).then((result) => {
        if (!cancelled) setData(result);
      }, console.error);
    };

    run();
    const subscription = addDatabaseChangeListener((event) => {
      if (watched.has(event.tableName)) run();
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });

    return () => {
      cancelled = true;
      subscription.remove();
      appState.remove();
    };
  }, [db, query, tablesKey]);

  return data;
}
