import { describe, expect, it } from 'vitest';
import { ValidationError } from '../api/errors';
import { employmentTypeForCreate, employmentTypeForUpdate, officeDaysToStore } from './work-style-rules';

const PARTNER = '01930000-0000-7000-8000-0000000000p1';

describe('officeDaysToStore（週○回まで出社可能の回数）', () => {
  it('週○回まで出社可能のときだけ回数を保存する', () => {
    expect(officeDaysToStore('PARTIAL_REMOTE', 3)).toBe(3);
    expect(officeDaysToStore('PARTIAL_REMOTE', undefined)).toBeNull();
  });
  it.each(['ONSITE_ONLY', 'FULL_REMOTE', null])('🔴 %s では回数を送っても保存しない', (mode) => {
    expect(officeDaysToStore(mode, 3)).toBeNull();
  });
});

describe('employmentTypeForCreate（登録時の所属区分）', () => {
  it('🔴 自社人材は未指定なら「自社プロパー」（3 つ目の値「自社」を作らない）', () => {
    expect(employmentTypeForCreate(null, undefined)).toBe('PROPER');
    expect(employmentTypeForCreate(null, null)).toBe('PROPER');
    expect(employmentTypeForCreate(null, 'FREELANCE')).toBe('FREELANCE');
  });
  it('🔴 取引先は所属区分を設定できない（422）', () => {
    expect(() => employmentTypeForCreate(PARTNER, 'PROPER')).toThrow(ValidationError);
    expect(employmentTypeForCreate(PARTNER, undefined)).toBeNull();
  });
});

describe('employmentTypeForUpdate（更新時の所属区分）', () => {
  it('送られなければ変えない / 2 値なら更新する', () => {
    expect(employmentTypeForUpdate(null, undefined)).toBeUndefined();
    expect(employmentTypeForUpdate(null, 'FREELANCE')).toBe('FREELANCE');
  });
  it('🔴 自社人材を未設定に戻せない / 取引先は設定できない', () => {
    expect(() => employmentTypeForUpdate(null, null)).toThrow(ValidationError);
    expect(() => employmentTypeForUpdate(PARTNER, 'PROPER')).toThrow(ValidationError);
    expect(employmentTypeForUpdate(PARTNER, undefined)).toBeUndefined();
  });
});
