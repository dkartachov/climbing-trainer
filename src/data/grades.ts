/**
 * Grade scales. Each discipline has one internal difficulty index that every scale maps onto, so
 * the profile can store a grade in any scale and the generator can aim at "your max minus one" in
 * whatever scale the user reads.
 *
 * - Bouldering index: the V number (VB is -1). Font grades sit on it by the usual conversion.
 * - Route index: 0 is French 4, each French step (6a → 6a+) is 1. Other scales sit on it by the usual
 *   conversion tables (Rockfax / theCrag style), which disagree by a step here and there: good enough
 *   for training targets.
 *
 * Scale keys and grade labels are stored in the database, so never rename one.
 */

export type GradeScale = { key: string; label: string; grades: readonly { label: string; index: number }[] };

const V_GRADES = [
  { label: 'VB', index: -1 },
  ...Array.from({ length: 18 }, (_, n) => ({ label: `V${n}`, index: n })),
];

const FONT_GRADES = [
  ['3', -1],
  ['4', 0],
  ['4+', 0.5],
  ['5', 1],
  ['5+', 2],
  ['6A', 3],
  ['6A+', 3.5],
  ['6B', 4],
  ['6B+', 4.5],
  ['6C', 5],
  ['6C+', 5.5],
  ['7A', 6],
  ['7A+', 7],
  ['7B', 8],
  ['7B+', 8.5],
  ['7C', 9],
  ['7C+', 10],
  ['8A', 11],
  ['8A+', 12],
  ['8B', 13],
  ['8B+', 14],
  ['8C', 15],
  ['8C+', 16],
  ['9A', 17],
] as const;

export const BOULDER_SCALES: readonly GradeScale[] = [
  { key: 'v', label: 'V-scale', grades: V_GRADES },
  { key: 'font', label: 'Font', grades: FONT_GRADES.map(([label, index]) => ({ label, index })) },
];

/** French, YDS, UIAA, Ewbank, British adjectival, British technical — one row per French grade. */
const ROUTE_TABLE = [
  ['4', '5.5', 'IV', '12', 'VD', '4a'],
  ['4+', '5.6', 'IV+', '13', 'S', '4a'],
  ['5a', '5.7', 'V', '14', 'HS', '4b'],
  ['5b', '5.8', 'V+', '15', 'VS', '4c'],
  ['5c', '5.9', 'VI-', '16', 'HVS', '5a'],
  ['6a', '5.10a', 'VI', '18', 'E1', '5a'],
  ['6a+', '5.10b', 'VI+', '19', 'E1', '5b'],
  ['6b', '5.10c', 'VII-', '20', 'E2', '5b'],
  ['6b+', '5.10d', 'VII', '21', 'E2', '5c'],
  ['6c', '5.11a', 'VII+', '22', 'E3', '5c'],
  ['6c+', '5.11b', 'VIII-', '23', 'E3', '6a'],
  ['7a', '5.11c', 'VIII', '24', 'E4', '6a'],
  ['7a+', '5.11d', 'VIII+', '25', 'E4', '6a'],
  ['7b', '5.12a', 'IX-', '26', 'E5', '6b'],
  ['7b+', '5.12b', 'IX', '27', 'E5', '6b'],
  ['7c', '5.12c', 'IX+', '28', 'E6', '6b'],
  ['7c+', '5.12d', 'X-', '29', 'E6', '6c'],
  ['8a', '5.13b', 'X', '30', 'E7', '6c'],
  ['8a+', '5.13c', 'X+', '31', 'E7', '7a'],
  ['8b', '5.13d', 'XI-', '32', 'E8', '7a'],
  ['8b+', '5.14a', 'XI', '33', 'E8', '7a'],
  ['8c', '5.14b', 'XI+', '34', 'E9', '7b'],
  ['8c+', '5.14c', 'XII-', '35', 'E9', '7b'],
  ['9a', '5.14d', 'XII', '36', 'E10', '7b'],
  ['9a+', '5.15a', 'XII+', '37', 'E10', '7c'],
  ['9b', '5.15b', 'XIII-', '38', 'E11', '7c'],
  ['9b+', '5.15c', 'XIII', '39', 'E11', '7c'],
  ['9c', '5.15d', 'XIII+', '40', 'E12', '7c'],
] as const;

/**
 * A scale from one column of the route table. Where neighbouring rows share a label (British E
 * grades span two French grades), the label sits on the first row of its run.
 */
function routeScale(key: string, label: string, column: number, extra: { label: string; index: number }[] = []) {
  const grades: { label: string; index: number }[] = [];
  ROUTE_TABLE.forEach((row, index) => {
    if (!grades.some((g) => g.label === row[column])) grades.push({ label: row[column], index });
  });
  grades.push(...extra);
  grades.sort((a, b) => a.index - b.index);
  return { key, label, grades };
}

export const ROUTE_SCALES: readonly GradeScale[] = [
  routeScale('french', 'French', 0),
  // 5.13a falls between French 7c+ and 8a.
  routeScale('yds', 'YDS', 1, [{ label: '5.13a', index: 16.5 }]),
  routeScale('uiaa', 'UIAA', 2),
  routeScale('ewbank', 'Ewbank', 3),
  routeScale('british_adj', 'British (E grades)', 4),
  routeScale('british_tech', 'British technical', 5),
];

export type Discipline = 'boulder' | 'route';

export function scalesFor(discipline: Discipline) {
  return discipline === 'boulder' ? BOULDER_SCALES : ROUTE_SCALES;
}

export function getScale(discipline: Discipline, key: string): GradeScale {
  const scales = scalesFor(discipline);
  return scales.find((s) => s.key === key) ?? scales[0];
}

/** The index of a grade label in a scale, or null if the scale doesn't have it. */
export function gradeIndex(discipline: Discipline, scaleKey: string, label: string): number | null {
  return getScale(discipline, scaleKey).grades.find((g) => g.label === label)?.index ?? null;
}

/** The scale's grade closest to an index, rounding down on ties (so targets don't creep up). */
export function gradeLabel(discipline: Discipline, scaleKey: string, index: number): string {
  const { grades } = getScale(discipline, scaleKey);
  let best = grades[0];
  for (const grade of grades) {
    if (Math.abs(grade.index - index) < Math.abs(best.index - index)) best = grade;
  }
  return best.label;
}

/** "V5–V6", or one grade when both ends land on the same label. */
export function gradeRangeLabel(discipline: Discipline, scaleKey: string, from: number, to: number): string {
  const low = gradeLabel(discipline, scaleKey, from);
  const high = gradeLabel(discipline, scaleKey, to);
  return low === high ? low : `${low}–${high}`;
}
