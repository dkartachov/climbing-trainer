import type { Dose, Exercise } from '@/data/types';

/** The smallest and largest amount of a dose: sets, or minutes. */
export function amountRange(dose: Dose): readonly [number, number] {
  return dose.kind === 'sets' ? dose.sets : dose.minutes;
}

/** How long an amount of an exercise takes, in seconds, including the rests between sets. */
export function doseSeconds(dose: Dose, amount: number): number {
  if (dose.kind === 'time') return amount * 60;
  return amount * dose.setSeconds + Math.max(0, amount - 1) * dose.restSeconds;
}

export function itemSeconds(exercise: Exercise, amount: number) {
  return doseSeconds(exercise.dose, amount);
}

/** The amount of an exercise that best fills `seconds`, within its range. */
export function amountForSeconds(dose: Dose, seconds: number): number {
  const [min, max] = amountRange(dose);
  const raw =
    dose.kind === 'time' ? seconds / 60 : (seconds + dose.restSeconds) / (dose.setSeconds + dose.restSeconds);
  return Math.min(max, Math.max(min, Math.round(raw)));
}

function formatRest(seconds: number) {
  if (seconds >= 60) {
    const minutes = seconds / 60;
    return `${Number.isInteger(minutes) ? minutes : minutes.toFixed(1)} min rest`;
  }
  return `${seconds} s rest`;
}

/** "5 × 10 s hang · 3 min rest", or "12 min". */
export function describeDose(dose: Dose, amount: number): string {
  if (dose.kind === 'time') return `${amount} min`;
  const sets = `${amount} × ${dose.unit}`;
  return amount > 1 && dose.restSeconds > 0 ? `${sets} · ${formatRest(dose.restSeconds)}` : sets;
}

/** Minutes, rounded, for display: "12 min". */
export function formatMinutes(seconds: number) {
  return `${Math.max(1, Math.round(seconds / 60))} min`;
}
