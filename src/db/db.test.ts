import { generateRoutine } from '@/lib/generator/generate';
import { createTestDb } from '@/test-utils/sqlite';

import { deleteGym, getGym, listGyms, saveGym } from './gyms';
import { DEFAULT_PROFILE, getProfile, saveProfile, toTrainingProfile, updateProfile, withGrade, withScale } from './profile';
import {
  clearSets,
  createDraft,
  finishSession,
  getActiveSession,
  getSession,
  getSets,
  lastGoal,
  lastPerformance,
  listDoneSessions,
  loadSuggestions,
  recentExerciseIds,
  saveSet,
  startSession,
  statsSince,
  updatePlan,
} from './sessions';
import { eraseAllData } from './reset';
import { SCHEMA_VERSION } from './schema';

describe('schema', () => {
  it('migrates to the latest version', async () => {
    const db = await createTestDb();
    const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(row?.user_version).toBe(SCHEMA_VERSION);
  });
});

describe('gyms', () => {
  it('creates, edits and deletes a gym with its equipment', async () => {
    const db = await createTestDb();
    const id = await saveGym(db, { name: ' Home ', notes: '', equipment: { hangboard: ['20mm'], pullup_bar: [] } });
    expect(await getGym(db, id)).toEqual({ id, name: 'Home', notes: '', equipment: { hangboard: ['20mm'], pullup_bar: [] } });

    await saveGym(db, { name: 'Garage', notes: 'cold', equipment: { rings: [] } }, id);
    expect(await getGym(db, id)).toEqual({ id, name: 'Garage', notes: 'cold', equipment: { rings: [] } });

    await saveGym(db, { name: 'Boulder Barn', notes: '', equipment: {} });
    expect((await listGyms(db)).map((g) => g.name)).toEqual(['Boulder Barn', 'Garage']);

    await deleteGym(db, id);
    expect(await getGym(db, id)).toBeNull();
    const rows = await db.getAllAsync('SELECT * FROM gym_equipment WHERE gym_id = ?', id);
    expect(rows).toEqual([]);
  });
});

describe('profile', () => {
  it('returns defaults until saved, then round-trips', async () => {
    const db = await createTestDb();
    expect(await getProfile(db)).toEqual(DEFAULT_PROFILE);
    const profile = { ...DEFAULT_PROFILE, boulderGrade: 'V6', yearsClimbing: 4, goals: ['power' as const], onboarded: true };
    await saveProfile(db, profile);
    expect(await getProfile(db)).toEqual(profile);
    await saveProfile(db, { ...profile, boulderGrade: 'V7' });
    expect((await getProfile(db)).boulderGrade).toBe('V7');
  });

  it('converts grades between scales and to indexes', () => {
    const graded = withGrade(withGrade(DEFAULT_PROFILE, 'boulder', 'V6'), 'route', '7a');
    expect(withScale(graded, 'boulder', 'font').boulderGrade).toBe('7A');
    expect(withScale(graded, 'route', 'yds').routeGrade).toBe('5.11c');
    const training = toTrainingProfile({ ...DEFAULT_PROFILE, boulderScale: 'font', boulderGrade: '7A', routeGrade: '6a' });
    expect(training.boulderIndex).toBe(6);
    expect(training.routeIndex).toBe(5);
  });
});

describe('changing the profile', () => {
  it('keeps a grade when switching scale and back', async () => {
    const db = await createTestDb();
    await updateProfile(db, (p) => withGrade(withScale(p, 'boulder', 'font'), 'boulder', '6A+'));
    await updateProfile(db, (p) => withScale(p, 'boulder', 'v'));
    expect((await getProfile(db)).boulderGrade).toBe('V3');
    await updateProfile(db, (p) => withScale(p, 'boulder', 'font'));
    expect((await getProfile(db)).boulderGrade).toBe('6A+');

    const route = withGrade(DEFAULT_PROFILE, 'route', '6a+');
    expect(withScale(withScale(route, 'route', 'british_adj'), 'route', 'french').routeGrade).toBe('6a+');
  });

  it('keeps every one of several quick changes', async () => {
    const db = await createTestDb();
    await Promise.all(
      (['fingers', 'elbow', 'knee'] as const).map((area) => updateProfile(db, (p) => ({ ...p, avoid: [...p.avoid, area] })))
    );
    expect((await getProfile(db)).avoid).toEqual(['fingers', 'elbow', 'knee']);
  });
});

describe('sessions', () => {
  const profile = toTrainingProfile({ ...DEFAULT_PROFILE, boulderGrade: 'V7', yearsClimbing: 6, yearsTraining: 2 });
  const plan = generateRoutine({
    goal: 'finger_strength',
    minutes: 60,
    equipment: { hangboard: [], bouldering_wall: [], pullup_bar: [], dumbbells: [], bands: [] },
    profile,
    recent: [],
    seed: 1,
  });
  const fingers = plan.blocks.findIndex((b) => b.role === 'fingers');
  const hang = plan.blocks[fingers].items[0];

  async function doSession(db: Awaited<ReturnType<typeof createTestDb>>, loads: number[]) {
    const gymId = await saveGym(db, { name: 'Gym', notes: '', equipment: {} });
    const id = await createDraft(db, { gymId, gymName: 'Gym', plan });
    await startSession(db, id);
    for (let s = 0; s < loads.length; s++) {
      await saveSet(db, id, { blockIndex: fingers, itemIndex: 0, setIndex: s, exerciseId: hang.exerciseId, done: true, loadKg: loads[s] });
    }
    await finishSession(db, id, 8, 'good');
    return id;
  }

  it('goes from draft to active to done, keeping one draft at a time', async () => {
    const db = await createTestDb();
    const gymId = await saveGym(db, { name: 'Gym', notes: '', equipment: {} });
    const first = await createDraft(db, { gymId, gymName: 'Gym', plan });
    const second = await createDraft(db, { gymId, gymName: 'Gym', plan });
    expect(await getSession(db, first)).toBeNull();

    expect(await getActiveSession(db)).toBeNull();
    await startSession(db, second);
    expect((await getActiveSession(db))?.id).toBe(second);

    await saveSet(db, second, { blockIndex: 0, itemIndex: 0, setIndex: 0, exerciseId: 'wu_general', done: true, loadKg: null });
    await saveSet(db, second, { blockIndex: 0, itemIndex: 0, setIndex: 0, exerciseId: 'wu_general', done: false, loadKg: null });
    expect((await getSets(db, second)).map((s) => s.done)).toEqual([false]);

    await finishSession(db, second, 7, '');
    const done = await getSession(db, second);
    expect(done?.status).toBe('done');
    expect(done?.rpe).toBe(7);
    expect(done?.plan).toEqual(plan);
    expect(await getActiveSession(db)).toBeNull();
    expect((await listDoneSessions(db)).map((s) => s.id)).toEqual([second]);
    expect(await lastGoal(db)).toBe('finger_strength');
  });

  it('puts unticked sets back to to-do', async () => {
    const db = await createTestDb();
    const gymId = await saveGym(db, { name: 'Gym', notes: '', equipment: {} });
    const id = await createDraft(db, { gymId, gymName: 'Gym', plan });
    await startSession(db, id);
    for (const setIndex of [0, 1, 2]) {
      await saveSet(db, id, { blockIndex: 1, itemIndex: 0, setIndex, exerciseId: hang.exerciseId, done: true, loadKg: null });
    }
    await clearSets(db, id, { blockIndex: 1, itemIndex: 0, setIndex: 1 });
    expect((await getSets(db, id)).map((s) => s.setIndex)).toEqual([0, 2]);
    await clearSets(db, id, { blockIndex: 1, itemIndex: 0 });
    expect(await getSets(db, id)).toEqual([]);
  });

  it('does not change a finished session', async () => {
    const db = await createTestDb();
    const id = await doSession(db, [10]);
    await finishSession(db, id, null, '');
    await saveSet(db, id, { blockIndex: fingers, itemIndex: 0, setIndex: 1, exerciseId: hang.exerciseId, done: true, loadKg: 10 });
    await clearSets(db, id, { blockIndex: fingers, itemIndex: 0 });
    await updatePlan(db, id, (p) => ({ ...p, blocks: [] }));
    const session = await getSession(db, id);
    expect([session?.rpe, session?.notes, session?.plan]).toEqual([8, 'good', plan]);
    expect(await getSets(db, id)).toHaveLength(1);
  });

  it('keeps every one of several quick plan changes', async () => {
    const db = await createTestDb();
    const gymId = await saveGym(db, { name: 'Gym', notes: '', equipment: {} });
    const id = await createDraft(db, { gymId, gymName: 'Gym', plan });
    const addNote = (note: string) => updatePlan(db, id, (p) => ({ ...p, notes: [...p.notes, note] }));
    await Promise.all([addNote('a'), addNote('b')]);
    expect((await getSession(db, id))?.plan.notes).toEqual(['a', 'b']);
  });

  it('ends a forgotten session at its last logged set, also when another one is started', async () => {
    const db = await createTestDb();
    const gymId = await saveGym(db, { name: 'Gym', notes: '', equipment: {} });
    const startForgotten = async () => {
      const id = await createDraft(db, { gymId, gymName: 'Gym', plan });
      await startSession(db, id);
      await saveSet(db, id, { blockIndex: 0, itemIndex: 0, setIndex: 0, exerciseId: 'wu_general', done: true, loadKg: null });
      await db.runAsync('UPDATE sessions SET started_at = ? WHERE id = ?', '2026-11-01T18:00:00.000Z', id);
      await db.runAsync('UPDATE session_sets SET logged_at = ? WHERE session_id = ?', '2026-11-01T18:40:00.000Z', id);
      return id;
    };
    const first = await startForgotten();
    await finishSession(db, first, null, '');
    expect((await getSession(db, first))?.endedAt).toBe('2026-11-01T18:40:00.000Z');

    const second = await startForgotten();
    const next = await createDraft(db, { gymId, gymName: 'Gym', plan });
    await startSession(db, next);
    expect((await getSession(db, second))?.status).toBe('done');
    expect((await getSession(db, second))?.endedAt).toBe('2026-11-01T18:40:00.000Z');
    expect((await getActiveSession(db))?.id).toBe(next);
  });

  it('erases everything, back to a first launch', async () => {
    const db = await createTestDb();
    await saveProfile(db, { ...DEFAULT_PROFILE, onboarded: true });
    await doSession(db, [10]);
    await eraseAllData(db);
    expect(await getProfile(db)).toEqual(DEFAULT_PROFILE);
    for (const table of ['gyms', 'gym_equipment', 'sessions', 'session_sets']) {
      expect(await db.getAllAsync(`SELECT * FROM ${table}`)).toEqual([]);
    }
  });

  it('keeps sessions when their gym is deleted', async () => {
    const db = await createTestDb();
    const id = await doSession(db, []);
    const session = await getSession(db, id);
    await deleteGym(db, session!.gymId!);
    expect((await getSession(db, id))?.gymName).toBe('Gym');
  });

  it('remembers recent exercises and suggests loads', async () => {
    const db = await createTestDb();
    expect(await loadSuggestions(db, plan)).toEqual({});
    await doSession(db, Array.from({ length: hang.amount }, () => 10));
    expect((await recentExerciseIds(db))[0]).toEqual([hang.exerciseId]);
    expect(await lastPerformance(db, hang.exerciseId)).toEqual({
      loads: Array.from({ length: hang.amount }, () => 10),
      doneSets: hang.amount,
      plannedSets: hang.amount,
    });
    const suggestions = await loadSuggestions(db, plan);
    expect(suggestions[hang.exerciseId]).toBe(12);

    // Missing a set keeps the load.
    await doSession(db, [12]);
    expect((await loadSuggestions(db, plan))[hang.exerciseId]).toBe(12);
  });

  it('counts sessions and minutes since a time', async () => {
    const db = await createTestDb();
    await doSession(db, []);
    const stats = await statsSince(db, new Date(Date.now() - 60_000).toISOString());
    expect(stats.sessions).toBe(1);
    expect((await statsSince(db, new Date(Date.now() + 60_000).toISOString())).sessions).toBe(0);
  });
});
