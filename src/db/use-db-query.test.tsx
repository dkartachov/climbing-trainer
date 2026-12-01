import { renderHook, waitFor } from '@testing-library/react-native';
import type { SQLiteDatabase } from 'expo-sqlite';

import { createTestDb } from '@/test-utils/sqlite';

import { listGyms, saveGym } from './gyms';
import { useDbQuery } from './use-db-query';
import { onTablesChanged, write } from './write';

let mockDb: SQLiteDatabase;
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => mockDb }));

const GYM_TABLES = ['gyms', 'gym_equipment'] as const;

beforeEach(async () => {
  mockDb = await createTestDb();
});

describe('write', () => {
  it('announces a change only once it can be read', async () => {
    const reads: Promise<string[]>[] = [];
    const stop = onTablesChanged(() => reads.push(listGyms(mockDb).then((gyms) => gyms.map((g) => g.name))));
    await saveGym(mockDb, { name: 'Home', notes: '', equipment: { hangboard: ['20mm'] } });
    stop();
    expect(await Promise.all(reads)).toEqual([['Home']]);
  });

  it('runs writes one at a time, and carries on after one fails', async () => {
    const order: string[] = [];
    const slow = write(['gyms'], async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      order.push('slow');
    });
    const failing = write(['gyms'], async () => {
      order.push('failing');
      throw new Error('no');
    });
    const last = write(['gyms'], async () => order.push('last'));
    await slow;
    await expect(failing).rejects.toThrow('no');
    await last;
    expect(order).toEqual(['slow', 'failing', 'last']);
  });
});

describe('useDbQuery', () => {
  it('shows a new gym, and a renamed one, without remounting', async () => {
    const { result } = await renderHook(() => useDbQuery(listGyms, GYM_TABLES));
    await waitFor(() => expect(result.current).toEqual([]));

    const id = await saveGym(mockDb, { name: 'Home', notes: '', equipment: { hangboard: [], mat: [] } });
    await waitFor(() => expect(result.current?.map((g) => g.name)).toEqual(['Home']));

    await saveGym(mockDb, { name: 'Garage', notes: '', equipment: { rings: [] } }, id);
    await waitFor(() => expect(result.current).toEqual([{ id, name: 'Garage', notes: '', equipment: { rings: [] } }]));
  });

  it('ignores a read that finishes after a newer one', async () => {
    const pending: ((value: string) => void)[] = [];
    const query = () => new Promise<string>((resolve) => pending.push(resolve));
    const { result } = await renderHook(() => useDbQuery(query, GYM_TABLES), { initialProps: undefined });
    await write(['gyms'], async () => undefined);
    expect(pending).toHaveLength(2);

    pending[1]('new');
    await waitFor(() => expect(result.current).toBe('new'));
    pending[0]('old');
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(result.current).toBe('new');
  });
});
