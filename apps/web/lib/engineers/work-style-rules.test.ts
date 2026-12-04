import { describe, expect, it } from 'vitest';
import { ValidationError } from '../api/errors';
import {
  affiliationKindForCreate,
  assertHostOnlyEngineerFields,
  conditionalFieldForCreate,
  conditionalFieldForUpdate,
  employmentTypeForCreate,
  employmentTypeForUpdate,
  officeDaysToStore,
} from './work-style-rules';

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

const HOST_SCOPE = { partnerCompanyId: null, ownerPartnerCompanyId: null } as const;
const PARTNER_USER_SCOPE = { partnerCompanyId: PARTNER, ownerPartnerCompanyId: PARTNER } as const;
/** 取引先所属の人材をホストが触る（RLS で見えないが、サービス側でも拒否する）。 */
const PARTNER_OWNED_SCOPE = { partnerCompanyId: null, ownerPartnerCompanyId: PARTNER } as const;

describe('✅ 2026-12-04 conditionalFieldForCreate（本人希望単価 / 所属企業名・商流の登録）', () => {
  it('条件を満たすときだけ保存する（未送信は null）', () => {
    expect(conditionalFieldForCreate(true, 700_000)).toBe(700_000);
    expect(conditionalFieldForCreate(true, undefined)).toBeNull();
  });
  it('🔴 条件を満たさなければ送られても保存しない（プロパーの希望単価 / 自社の商流）', () => {
    expect(conditionalFieldForCreate(false, 700_000)).toBeNull();
    expect(conditionalFieldForCreate(false, 3)).toBeNull();
  });
});

describe('✅ 2026-12-04 conditionalFieldForUpdate（条件つきの項目の更新）', () => {
  it('条件を満たすままなら送られた値（未送信は変えない）', () => {
    expect(conditionalFieldForUpdate({ applies: true, touched: false }, 650_000)).toBe(650_000);
    expect(conditionalFieldForUpdate({ applies: true, touched: false }, null)).toBeNull();
    expect(conditionalFieldForUpdate({ applies: true, touched: true }, undefined)).toBeUndefined();
  });
  it('🔴 条件を外したら古い値を消す（値を送っていなくても）', () => {
    expect(conditionalFieldForUpdate({ applies: false, touched: true }, undefined)).toBeNull();
    expect(conditionalFieldForUpdate({ applies: false, touched: false }, 650_000)).toBeNull();
  });
  it('条件も値も触らない PATCH では列に触れない', () => {
    expect(conditionalFieldForUpdate({ applies: false, touched: false }, undefined)).toBeUndefined();
  });
});

describe('affiliationKindForCreate（所属。暫定: Issue #254）', () => {
  it('未指定は自社', () => {
    expect(affiliationKindForCreate(undefined)).toBe('OWN');
    expect(affiliationKindForCreate('BP')).toBe('BP');
  });
});

describe('🔴 assertHostOnlyEngineerFields（#16 PATCH の自社人材だけの項目）', () => {
  const FIELDS = ['residencePrefecture', 'nearestStation', 'employmentType', 'affiliationKind', 'affiliationLabel', 'commercialTier', 'desiredUnitPrice'] as const;
  it('自社の利用者 × 自社人材は通す', () => {
    expect(() => assertHostOnlyEngineerFields(HOST_SCOPE, { residencePrefecture: '13', nearestStation: '渋谷駅' }, FIELDS)).not.toThrow();
  });
  it.each([
    ['取引先の利用者', PARTNER_USER_SCOPE],
    ['取引先の人材', PARTNER_OWNED_SCOPE],
  ])('🔴 %s の在住・最寄り駅・所属・商流・本人希望単価は 400（null でも）', (_label, scope) => {
    expect(() => assertHostOnlyEngineerFields(scope, { residencePrefecture: '13' }, FIELDS)).toThrow(ValidationError);
    expect(() => assertHostOnlyEngineerFields(scope, { nearestStation: null }, FIELDS)).toThrow(ValidationError);
    expect(() => assertHostOnlyEngineerFields(scope, { desiredUnitPrice: 700_000 }, FIELDS)).toThrow(ValidationError);
    expect(() => assertHostOnlyEngineerFields(scope, { affiliationKind: 'BP' }, FIELDS)).toThrow(ValidationError);
    expect(() => assertHostOnlyEngineerFields(scope, { affiliationLabel: '株式会社テスト' }, FIELDS)).toThrow(ValidationError);
    expect(() => assertHostOnlyEngineerFields(scope, { commercialTier: 2 }, FIELDS)).toThrow(ValidationError);
    expect(() => assertHostOnlyEngineerFields(scope, { displayName: 'x' }, FIELDS)).not.toThrow();
  });
  it('拒否した項目名を `body.*` で返す', () => {
    try {
      assertHostOnlyEngineerFields(PARTNER_USER_SCOPE, { residencePrefecture: '13', nearestStation: 'x' }, FIELDS);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      expect((error as ValidationError).details).toEqual(['body.residencePrefecture', 'body.nearestStation']);
    }
  });
});
