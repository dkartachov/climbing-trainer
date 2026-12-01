/// <reference types="node" />

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';

import { migrateDbIfNeeded } from '@/db/schema';

const opened: { sqlite: DatabaseSync; directory: string }[] = [];

afterAll(() => {
  for (const { sqlite, directory } of opened.splice(0)) {
    sqlite.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

function wrap(sqlite: DatabaseSync, path: string): SQLiteDatabase {
  const db = {
    execAsync: async (sql: string) => sqlite.exec(sql),
    runAsync: async (sql: string, ...params: SQLInputValue[]) => {
      const { lastInsertRowid, changes } = sqlite.prepare(sql).run(...params);
      return { lastInsertRowId: Number(lastInsertRowid), changes: Number(changes) };
    },
    getFirstAsync: async (sql: string, ...params: SQLInputValue[]) => sqlite.prepare(sql).get(...params) ?? null,
    getAllAsync: async (sql: string, ...params: SQLInputValue[]) => sqlite.prepare(sql).all(...params),
    withTransactionAsync: async (task: () => Promise<void>) => {
      sqlite.exec('BEGIN');
      try {
        await task();
        sqlite.exec('COMMIT');
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
    // As in expo-sqlite: on its own connection, so others see nothing until the commit, which comes
    // some time after the last write.
    withExclusiveTransactionAsync: async (task: (txn: SQLiteDatabase) => Promise<void>) => {
      const connection = new DatabaseSync(path);
      const txn = wrap(connection, path);
      try {
        await txn.withTransactionAsync(async () => {
          await task(txn);
          await new Promise((resolve) => setTimeout(resolve, 1));
        });
      } finally {
        connection.close();
      }
    },
  };
  return db as unknown as SQLiteDatabase;
}

/**
 * A fresh database, migrated to the latest schema. Backed by Node's built-in SQLite, wrapped in the
 * parts of the expo-sqlite API the app uses, so queries run against real SQL. It's a file, so
 * exclusive transactions get a second connection.
 */
export async function createTestDb(): Promise<SQLiteDatabase> {
  const directory = mkdtempSync(join(tmpdir(), 'cruxwork-test-'));
  const path = join(directory, 'test.db');
  const sqlite = new DatabaseSync(path);
  opened.push({ sqlite, directory });
  const db = wrap(sqlite, path);
  await migrateDbIfNeeded(db);
  return db;
}
