import { sessionEnd, sessionMinutes } from './session-time';

const at = (time: string) => `2026-11-30T${time}:00.000Z`;

describe('sessionEnd', () => {
  const session = { startedAt: at('18:00'), lastLoggedAt: at('18:50'), plannedMinutes: 60 };

  it('is now for a session finished normally', () => {
    expect(sessionEnd(session, new Date(at('19:05'))).toISOString()).toBe(at('19:05'));
  });

  it('is now for a long session with few sets ticked, within its planned time', () => {
    const long = { startedAt: at('16:00'), lastLoggedAt: at('16:10'), plannedMinutes: 120 };
    expect(sessionEnd(long, new Date(at('18:10'))).toISOString()).toBe(at('18:10'));
  });

  it('is the last logged set for a session finished the next day', () => {
    expect(sessionEnd(session, new Date('2026-12-01T09:00:00.000Z')).toISOString()).toBe(at('18:50'));
  });

  it('is the planned time for a forgotten session with nothing logged', () => {
    const empty = { ...session, lastLoggedAt: null };
    expect(sessionEnd(empty, new Date('2026-12-01T09:00:00.000Z')).toISOString()).toBe(at('19:00'));
  });
});

it('sessionMinutes is the time trained, or the planned time', () => {
  expect(sessionMinutes({ startedAt: at('18:00'), endedAt: at('18:45'), plannedMinutes: 60 })).toBe(45);
  expect(sessionMinutes({ startedAt: null, endedAt: null, plannedMinutes: 60 })).toBe(60);
});
