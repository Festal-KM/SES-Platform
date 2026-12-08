import { describe, expect, it } from 'vitest';
import { mergeIntake } from './merge';

const EMPTY = { values: { displayName: '', availability: 'WORKING', unitPrice: '' }, skills: [], candidates: {} };

describe('mergeIntake', () => {
  it('fills empty fields and marks them', () => {
    const result = mergeIntake(EMPTY, [{ source: '貼り付けた文章', values: { unitPrice: '800000', availability: 'STANDBY' }, skills: [] }]);
    expect(result.values).toMatchObject({ unitPrice: '800000', availability: 'STANDBY' });
    expect(result.filled).toEqual(['unitPrice', 'availability']);
    expect(result.candidates).toEqual({});
  });

  it('never overwrites an entered value; a different value becomes a candidate', () => {
    const current = { ...EMPTY, values: { ...EMPTY.values, unitPrice: '750000' } };
    const result = mergeIntake(current, [{ source: 'sheet.xlsx', values: { unitPrice: '800000' }, skills: [] }]);
    expect(result.values.unitPrice).toBe('750000');
    expect(result.filled).toEqual([]);
    expect(result.candidates).toEqual({ unitPrice: [{ value: '800000', source: 'sheet.xlsx' }] });
  });

  it('text wins over a file; the file value that differs is kept as a candidate', () => {
    const result = mergeIntake(EMPTY, [
      { source: '貼り付けた文章', values: { unitPrice: '800000' }, skills: [] },
      { source: 'sheet.xlsx', values: { unitPrice: '700000', displayName: '山田 太郎' }, skills: [] },
    ]);
    expect(result.values).toMatchObject({ unitPrice: '800000', displayName: '山田 太郎' });
    expect(result.candidates).toEqual({ unitPrice: [{ value: '700000', source: 'sheet.xlsx' }] });
  });

  it('the same value is not a conflict', () => {
    const current = { ...EMPTY, values: { ...EMPTY.values, unitPrice: '800000' } };
    expect(mergeIntake(current, [{ source: 'a', values: { unitPrice: '800000' }, skills: [] }]).candidates).toEqual({});
  });

  it('adds new skills and fills missing years only', () => {
    const current = { ...EMPTY, skills: [{ skillId: 's1', name: 'Java', yearsOfExperience: '', level: '' }, { skillId: 's2', name: 'AWS', yearsOfExperience: '2', level: '' }] };
    const result = mergeIntake(current, [{ source: 'a', values: {}, skills: [
      { skillId: 's1', name: 'Java', years: 5 },
      { skillId: 's2', name: 'AWS', years: 4 },
      { skillId: 's3', name: 'React', years: null },
    ] }]);
    expect(result.skills).toEqual([
      { skillId: 's1', name: 'Java', yearsOfExperience: '5', level: '' },
      { skillId: 's2', name: 'AWS', yearsOfExperience: '2', level: '' },
      { skillId: 's3', name: 'React', yearsOfExperience: '', level: '' },
    ]);
    expect(result.filled).toEqual(['skills']);
  });
});
