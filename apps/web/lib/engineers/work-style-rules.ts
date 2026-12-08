// apps/web/lib/engineers/work-style-rules.ts
// ✅ 2026-12-02（宮田の指示）: 所属区分（自社プロパー / 自社フリーランス）と「週○回まで出社可能」の回数の
// 保存規則。🔴 画面だけで守らず、サービス（API）がここを通す（コードレビューの指摘）。純粋関数のみ。
import type { EngineerAffiliationKind, EngineerEmploymentType } from '@ses/db';
import { ValidationError } from '../api/errors';

/** 🔴 回数は勤務形態が「週○回まで出社可能」（`PARTIAL_REMOTE`）のときだけ保存する。それ以外は `null`。 */
export function officeDaysToStore(remoteMode: string | null, days: number | null | undefined): number | null {
  return remoteMode === 'PARTIAL_REMOTE' ? (days ?? null) : null;
}

/**
 * 登録時の所属区分。
 * 🔴 自社人材は必ず 2 値のどちらか（未指定なら「自社プロパー」）。取引先の人材は持たない
 *    （送ってきたら 422。取引先が自社人材の区分を名乗れる経路を作らない）。
 */
export function employmentTypeForCreate(
  partnerCompanyId: string | null,
  requested: EngineerEmploymentType | null | undefined,
): EngineerEmploymentType | null {
  if (partnerCompanyId !== null) {
    if (requested !== undefined && requested !== null) throw new ValidationError(['body.employmentType']);
    return null;
  }
  return requested ?? 'PROPER';
}

/**
 * 更新時の所属区分（`undefined` = 変えない）。
 * 🔴 取引先は設定できない / 自社人材は `null`（未設定）に戻せない。
 */
export function employmentTypeForUpdate(
  partnerCompanyId: string | null,
  requested: EngineerEmploymentType | null | undefined,
): EngineerEmploymentType | undefined {
  if (requested === undefined) return undefined;
  if (partnerCompanyId !== null || requested === null) throw new ValidationError(['body.employmentType']);
  return requested;
}

/**
 * ✅ 2026-12-04（宮田の指示）: 条件つきの項目（本人希望単価 = フリーランスのとき / 所属企業名・商流 = 所属が BP のとき。
 * 所属・所属企業名・商流は暫定: Issue #254）の登録時の保存値。条件を満たさなければ `null` を保存する。
 * 🔴 取引先からの拒否は `assertHostOnlyEngineerFields` が先に行う（ここは保存値の決定だけ）。
 */
export function conditionalFieldForCreate<T>(applies: boolean, requested: T | null | undefined): T | null {
  return applies ? (requested ?? null) : null;
}

/**
 * 条件つきの項目の更新時の保存値（`undefined` = 列に触れない）。
 * 🔴 条件を外す PATCH（例: フリーランス → プロパー、BP → 自社）では、値を送っていなくても `null` に倒す
 *    （古い単価・所属企業名・商流を残さない）。条件も値も触らない PATCH では列に触れない。
 */
export function conditionalFieldForUpdate<T>(
  condition: { readonly applies: boolean; readonly touched: boolean },
  requested: T | null | undefined,
): T | null | undefined {
  if (!condition.applies) return requested !== undefined || condition.touched ? null : undefined;
  return requested;
}

/** 登録時の所属（自社 / BP）。🔴 取引先の人材は持たない（列は NOT NULL なので既定の `OWN` を入れ、表示では出さない）。 */
export function affiliationKindForCreate(requested: EngineerAffiliationKind | undefined): EngineerAffiliationKind {
  return requested ?? 'OWN';
}

/**
 * 🔴 自社人材だけの項目（在住・最寄り駅・所属区分・所属・所属企業名・商流・本人希望単価）。
 *    取引先の利用者・取引先の人材からは受け付けない（`null` でも 400）。画面が送らないことだけに頼らない（コードレビューの指摘）。
 */
export function assertHostOnlyEngineerFields(
  scope: { readonly partnerCompanyId: string | null; readonly ownerPartnerCompanyId: string | null },
  patch: Readonly<Record<string, unknown>>,
  fields: readonly string[],
): void {
  if (scope.partnerCompanyId === null && scope.ownerPartnerCompanyId === null) return;
  const sent = fields.filter((field) => patch[field] !== undefined);
  if (sent.length > 0) throw new ValidationError(sent.map((field) => `body.${field}`));
}
