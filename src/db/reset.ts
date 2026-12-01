import type { SQLiteDatabase } from 'expo-sqlite';

import { write } from './write';

/** Deletes everything the user has entered, as on a first launch. Only the dev tools use it. */
export async function eraseAllData(db: SQLiteDatabase) {
  // Children first: a transaction's own connection doesn't cascade deletes.
  const tables = ['session_sets', 'sessions', 'gym_equipment', 'gyms', 'profile'] as const;
  await write(tables, () =>
    db.withExclusiveTransactionAsync(async (txn) => {
      for (const table of tables) await txn.runAsync(`DELETE FROM ${table}`);
    })
  );
}
