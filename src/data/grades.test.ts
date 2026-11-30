import { BOULDER_SCALES, gradeIndex, gradeLabel, gradeRangeLabel, ROUTE_SCALES } from './grades';

describe('grades', () => {
  it('has grades in increasing order with unique labels in every scale', () => {
    for (const scale of [...BOULDER_SCALES, ...ROUTE_SCALES]) {
      const labels = scale.grades.map((g) => g.label);
      expect(new Set(labels).size).toBe(labels.length);
      for (let i = 1; i < scale.grades.length; i++) {
        expect(scale.grades[i].index).toBeGreaterThan(scale.grades[i - 1].index);
      }
    }
  });

  it('converts between scales', () => {
    expect(gradeLabel('boulder', 'font', gradeIndex('boulder', 'v', 'V4')!)).toBe('6B');
    expect(gradeLabel('boulder', 'v', gradeIndex('boulder', 'font', '7A+')!)).toBe('V7');
    expect(gradeLabel('route', 'yds', gradeIndex('route', 'french', '8a')!)).toBe('5.13b');
    expect(gradeLabel('route', 'uiaa', gradeIndex('route', 'french', '6b')!)).toBe('VII-');
    expect(gradeLabel('route', 'british_adj', gradeIndex('route', 'french', '6c')!)).toBe('E3');
  });

  it('formats ranges and clamps to the scale', () => {
    expect(gradeRangeLabel('boulder', 'v', 5, 6)).toBe('V5–V6');
    expect(gradeRangeLabel('boulder', 'v', 6, 6)).toBe('V6');
    expect(gradeLabel('boulder', 'v', 40)).toBe('V17');
    expect(gradeIndex('boulder', 'v', 'nope')).toBeNull();
  });
});
