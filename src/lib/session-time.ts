/** When a session ended and how long it took. Pure. */

/** A session left this long after its last activity, and past its planned time, was forgotten. */
const FORGOTTEN_AFTER_MINUTES = 90;

type SessionTimes = {
  startedAt: string | null;
  /** When the last set was logged, or null when none was. */
  lastLoggedAt: string | null;
  plannedMinutes: number;
};

/**
 * When a session being finished at `now` really ended: now, unless it was left open long after
 * training stopped. A forgotten session ends at its last logged set, or after its planned time when
 * nothing was logged, so it doesn't count as a day of training.
 */
export function sessionEnd({ startedAt, lastLoggedAt, plannedMinutes }: SessionTimes, now: Date): Date {
  if (!startedAt) return now;
  const start = new Date(startedAt).getTime();
  const limit = FORGOTTEN_AFTER_MINUTES * 60_000;
  const planned = plannedMinutes * 60_000;
  const lastActive = lastLoggedAt ? new Date(lastLoggedAt).getTime() : start;
  const forgotten = now.getTime() - lastActive > limit && now.getTime() - start > planned + limit;
  if (!forgotten) return now;
  return new Date(lastLoggedAt ? Math.max(start, lastActive) : start + planned);
}

/** Minutes trained, or the planned time when the session has no start and end. */
export function sessionMinutes(session: { startedAt: string | null; endedAt: string | null; plannedMinutes: number }) {
  if (!session.startedAt || !session.endedAt) return session.plannedMinutes;
  return Math.max(0, (new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime()) / 60_000);
}
