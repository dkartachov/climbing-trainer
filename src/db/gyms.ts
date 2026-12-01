import type { SQLiteDatabase } from 'expo-sqlite';

import { isEquipmentKey, type GymEquipment } from '@/data/equipment';

import { write } from './write';

export type Gym = { id: number; name: string; notes: string; equipment: GymEquipment };

type GymRow = { id: number; name: string; notes: string };
type EquipmentRow = { gym_id: number; equipment_key: string; options: string };

function parseOptions(json: string): string[] {
  try {
    const value = JSON.parse(json);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function withEquipment(gyms: GymRow[], rows: EquipmentRow[]): Gym[] {
  return gyms.map((gym) => {
    const equipment: GymEquipment = {};
    for (const row of rows) {
      // Keys no longer in the catalogue are ignored rather than breaking the gym.
      if (row.gym_id === gym.id && isEquipmentKey(row.equipment_key)) {
        equipment[row.equipment_key] = parseOptions(row.options);
      }
    }
    return { ...gym, equipment };
  });
}

export async function listGyms(db: SQLiteDatabase): Promise<Gym[]> {
  const gyms = await db.getAllAsync<GymRow>('SELECT id, name, notes FROM gyms ORDER BY name COLLATE NOCASE, id');
  const rows = await db.getAllAsync<EquipmentRow>('SELECT gym_id, equipment_key, options FROM gym_equipment');
  return withEquipment(gyms, rows);
}

export async function getGym(db: SQLiteDatabase, id: number): Promise<Gym | null> {
  const gym = await db.getFirstAsync<GymRow>('SELECT id, name, notes FROM gyms WHERE id = ?', id);
  if (!gym) return null;
  const rows = await db.getAllAsync<EquipmentRow>(
    'SELECT gym_id, equipment_key, options FROM gym_equipment WHERE gym_id = ?',
    id
  );
  return withEquipment([gym], rows)[0];
}

export type GymInput = { name: string; notes: string; equipment: GymEquipment };

/** Creates a gym, or replaces an existing one's name, notes and equipment. Returns its id. */
export async function saveGym(db: SQLiteDatabase, input: GymInput, id?: number): Promise<number> {
  let gymId = id ?? 0;
  await write(['gyms', 'gym_equipment'], () => db.withExclusiveTransactionAsync(async (txn) => {
    if (id === undefined) {
      const result = await txn.runAsync(
        'INSERT INTO gyms (name, notes, created_at) VALUES (?, ?, ?)',
        input.name.trim(),
        input.notes,
        new Date().toISOString()
      );
      gymId = result.lastInsertRowId;
    } else {
      await txn.runAsync('UPDATE gyms SET name = ?, notes = ? WHERE id = ?', input.name.trim(), input.notes, id);
      await txn.runAsync('DELETE FROM gym_equipment WHERE gym_id = ?', id);
    }
    for (const [key, options] of Object.entries(input.equipment)) {
      if (!options) continue;
      await txn.runAsync(
        'INSERT INTO gym_equipment (gym_id, equipment_key, options) VALUES (?, ?, ?)',
        gymId,
        key,
        JSON.stringify(options)
      );
    }
  }));
  return gymId;
}

export async function deleteGym(db: SQLiteDatabase, id: number) {
  // Its sessions stay, without a gym.
  await write(['gyms', 'gym_equipment', 'sessions'], () => db.runAsync('DELETE FROM gyms WHERE id = ?', id));
}
