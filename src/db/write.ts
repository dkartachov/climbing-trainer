/**
 * Every write to the database goes through `write`, which does two things:
 *
 * - Runs writes one at a time, so a write that reads first (change the profile, change a plan) never
 *   works on a value another write is about to replace, and transactions never meet a locked database.
 * - Tells live queries (`useDbQuery`) which tables changed once the write is finished. SQLite's own
 *   change events come *before* a transaction commits, so a screen reading then would get, and keep,
 *   the old data.
 *
 * Don't call `write` inside a `write`: the inner one would wait for the outer one forever.
 */
export type Table = 'gyms' | 'gym_equipment' | 'profile' | 'sessions' | 'session_sets';

type Listener = (tables: readonly Table[]) => void;

const listeners = new Set<Listener>();
let queue: Promise<unknown> = Promise.resolve();

export function onTablesChanged(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function write<T>(tables: readonly Table[], task: () => Promise<T>): Promise<T> {
  const result = queue.then(task).then((value) => {
    listeners.forEach((listener) => listener(tables));
    return value;
  });
  // A failed write must not block the next ones; the caller still gets its error from `result`.
  queue = result.catch(() => undefined);
  return result;
}
