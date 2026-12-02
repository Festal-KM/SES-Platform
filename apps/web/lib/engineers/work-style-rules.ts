// apps/web/lib/engineers/work-style-rules.ts
// ✅ 2026-12-02（宮田の指示）: 所属区分（自社プロパー / 自社フリーランス）と「週○日リモート希望」の日数の
// 保存規則。🔴 画面だけで守らず、サービス（API）がここを通す（コードレビューの指摘）。純粋関数のみ。
import type { EngineerEmploymentType } from '@ses/db';
import { ValidationError } from '../api/errors';

/** 🔴 日数は勤務形態が「週○日リモート希望」（`PARTIAL_REMOTE`）のときだけ保存する。それ以外は `null`。 */
export function remoteDaysToStore(remoteMode: string | null, days: number | null | undefined): number | null {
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
