// apps/web/lib/engineers/labels.ts
// エンジニア台帳の値集合 → 文言キーの写像（`S-007` / `S-005` / `S-006`）。T-05-01。
//
// 🔴 文言そのものは `packages/i18n` が唯一の出所（`CLAUDE.md` §3.5）。ここは写像だけを持つ。
// 🔴 テンプレートリテラルでキーを組み立てない（`lib/tenants/labels.ts` と同じ規律）。
//    `Record<値集合, MessageKey>` にすることで、**値が増えたら文言の割り当てをコンパイラが強制する**
//    （割り当て漏れが「コードがそのまま画面に出る」形で表に出るのを防ぐ）。
import type { EngineerAffiliationKind, EngineerAvailability, EngineerCareerSource, EngineerEmploymentType, EngineerGender, RemoteMode } from '@ses/db';
import { t, type MessageKey } from '@ses/i18n';

/**
 * 🔴 所属区分の表示（`F-008 AC-2`）。**値は認証コンテキストから来る**（行の値でも入力でもない）。
 *    パートナー所属の利用者には「取引先（自社）」と出す —— 他社の名前は出さない
 *    （`CLAUDE.md` §3.1 の 🔴「パートナー同士が相互に参照できる経路を 1 つも作らない」）。
 * 🔴 `S-006`（詳細）と `S-007`（登録・編集）の共通の出所。2 画面に書き写さない。
 */
export function engineerOwnershipLabel(partnerCompanyId: string | null): string {
  return partnerCompanyId === null
    ? t('engineers.ownership.host')
    : t('engineers.ownership.partner');
}

/** `EngineerSkill.level`（1..5）。`null` は「未設定」。 */
export const ENGINEER_SKILL_LEVELS = [1, 2, 3, 4, 5] as const;

export type EngineerSkillLevel = (typeof ENGINEER_SKILL_LEVELS)[number];

export const ENGINEER_AVAILABILITY_MESSAGE_KEYS: Readonly<
  Record<EngineerAvailability, MessageKey>
> = {
  WORKING: 'engineers.availability.WORKING',
  STANDBY_SCHEDULED: 'engineers.availability.STANDBY_SCHEDULED',
  STANDBY: 'engineers.availability.STANDBY',
  INACTIVE: 'engineers.availability.INACTIVE',
};

export const REMOTE_MODE_MESSAGE_KEYS: Readonly<Record<RemoteMode, MessageKey>> = {
  FULL_REMOTE: 'engineers.remoteMode.FULL_REMOTE',
  PARTIAL_REMOTE: 'engineers.remoteMode.PARTIAL_REMOTE',
  ONSITE_ONLY: 'engineers.remoteMode.ONSITE_ONLY',
};

/** ✅ 2026-12-02: 性別（コピペ用サマリの【氏名】と詳細だけ）。 */
export const ENGINEER_GENDER_MESSAGE_KEYS: Readonly<Record<EngineerGender, MessageKey>> = {
  MALE: 'engineers.gender.MALE',
  FEMALE: 'engineers.gender.FEMALE',
  OTHER: 'engineers.gender.OTHER',
};

/** 性別の選択肢の並び（`ENGINEER_GENDERS` と同じ。クライアントから `@ses/db` の値を読まないためここに置く）。 */
export const ENGINEER_GENDER_OPTIONS = Object.keys(ENGINEER_GENDER_MESSAGE_KEYS) as readonly EngineerGender[];

/** ✅ 2026-12-02: 所属区分（自社プロパー / 自社フリーランス）。 */
export const ENGINEER_EMPLOYMENT_TYPE_MESSAGE_KEYS: Readonly<Record<EngineerEmploymentType, MessageKey>> = {
  PROPER: 'engineers.employmentType.PROPER',
  FREELANCE: 'engineers.employmentType.FREELANCE',
};

/** ✅ 2026-12-04（暫定: Issue #254）: 所属（自社 / BP）。所属区分とは独立した軸。 */
export const ENGINEER_AFFILIATION_KIND_MESSAGE_KEYS: Readonly<Record<EngineerAffiliationKind, MessageKey>> = {
  OWN: 'engineers.affiliationKind.OWN',
  BP: 'engineers.affiliationKind.BP',
};

/** 所属の選択肢の並び（クライアントから `@ses/db` の値を読まないためここに置く）。 */
export const ENGINEER_AFFILIATION_KIND_OPTIONS = Object.keys(ENGINEER_AFFILIATION_KIND_MESSAGE_KEYS) as readonly EngineerAffiliationKind[];

/** ✅ 2026-12-04（暫定: Issue #254）: 商流（何社先。`engineers.commercial_tier` の CHECK 1..5 と同じ）。 */
export const ENGINEER_COMMERCIAL_TIER_MESSAGE_KEYS: Readonly<Record<1 | 2 | 3 | 4 | 5, MessageKey>> = {
  1: 'engineers.commercialTier.1',
  2: 'engineers.commercialTier.2',
  3: 'engineers.commercialTier.3',
  4: 'engineers.commercialTier.4',
  5: 'engineers.commercialTier.5',
};

export const ENGINEER_COMMERCIAL_TIER_OPTIONS = [1, 2, 3, 4, 5] as const;

/** BP の所属区分の表示（自社は `ENGINEER_EMPLOYMENT_TYPE_MESSAGE_KEYS`）。 */
const BP_EMPLOYMENT_TYPE_MESSAGE_KEYS: Readonly<Record<EngineerEmploymentType, MessageKey>> = {
  PROPER: 'engineers.ownershipDisplay.BP_PROPER',
  FREELANCE: 'engineers.ownershipDisplay.BP_FREELANCE',
};

/**
 * ✅ 2026-12-02（宮田の指示）: 自社人材の所属区分は「自社プロパー」「自社フリーランス」のいずれか。
 * ✅ 2026-12-04（暫定: Issue #254）: 所属が BP なら「BPプロパー」「BPフリーランス」。🔴 所属企業名・商流は出さない。
 * 取引先の人材は従来どおり「取引先」、自社で未設定（区分の導入前の行）は「自社」。
 */
export function engineerOwnershipDisplay(
  ownership: 'HOST' | 'PARTNER',
  employmentType: EngineerEmploymentType | null | undefined,
  affiliationKind?: EngineerAffiliationKind | null,
): string {
  if (ownership === 'PARTNER') return t('engineers.ownership.partner');
  if (!employmentType) return t('engineers.ownership.host');
  return t((affiliationKind === 'BP' ? BP_EMPLOYMENT_TYPE_MESSAGE_KEYS : ENGINEER_EMPLOYMENT_TYPE_MESSAGE_KEYS)[employmentType]);
}

/**
 * ✅ 2026-12-02（宮田の指示）: 希望勤務形態は「常駐可 ＞ 週○回まで出社可能 ＞ フルリモート」。
 * 値は `remote_mode`（`ONSITE_ONLY` / `PARTIAL_REMOTE` / `FULL_REMOTE`）と出社可能な回数から組む。未設定は `null`。
 */
export function engineerWorkStyleLabel(
  remoteMode: RemoteMode | null,
  officeDaysPerWeek: number | null | undefined,
): string | null {
  if (remoteMode === null) return null;
  if (remoteMode === 'ONSITE_ONLY') return t('engineers.workStyle.ONSITE_ONLY');
  if (remoteMode === 'FULL_REMOTE') return t('engineers.workStyle.FULL_REMOTE');
  return officeDaysPerWeek
    ? t('engineers.workStyle.PARTIAL_REMOTE_DAYS').replace('{days}', String(officeDaysPerWeek))
    : t('engineers.workStyle.PARTIAL_REMOTE');
}

export const ENGINEER_SKILL_LEVEL_MESSAGE_KEYS: Readonly<
  Record<EngineerSkillLevel, MessageKey>
> = {
  1: 'engineers.skills.level.1',
  2: 'engineers.skills.level.2',
  3: 'engineers.skills.level.3',
  4: 'engineers.skills.level.4',
  5: 'engineers.skills.level.5',
};

/**
 * 🔴 T-09-12: 経歴の入力元（`EngineerCareer.source`。docs/04 §S-006 セクション 8「行ごとに入力元のラベル」）。
 *    `EXTRACTED` は Phase 2 の `#16b` が作る行であり、Phase 1 では `MANUAL` しか現れないが、
 *    値集合の網羅はコンパイラに強制させる（`Record<EngineerCareerSource, MessageKey>`）。
 */
export const ENGINEER_CAREER_SOURCE_MESSAGE_KEYS: Readonly<Record<EngineerCareerSource, MessageKey>> = {
  MANUAL: 'engineers.careers.source.MANUAL',
  EXTRACTED: 'engineers.careers.source.EXTRACTED',
};

// 🔴 T-06-01: 都道府県（JIS X 0401）の写像は `lib/format/prefectures.ts` へ移した。
//    案件（`S-012` の勤務地）も同じ写像を使うため、機能モジュールに置いたままだと
//    「案件の画面がエンジニアの labels を import する」形になる（`lib/format/db-values.ts` と同じ判断）。
//    re-export は置かない —— 入口が 2 つあると片方だけが残る。

/**
 * ✅ 2026-12-04: スキル辞書のカテゴリの表示名。新規登録（`S-007` のカテゴリ → スキル選択）と人材詳細
 *    （`S-006` の右カラムのスキル分類）が同じ 1 つの表を使う（登録画面から移した）。
 *    🔴 表に無いカテゴリは値をそのまま出す（辞書に新しいカテゴリが足されても画面を落とさない）。
 */
export const SKILL_CATEGORY_MESSAGE_KEYS: Readonly<Record<string, MessageKey>> = {
  LANGUAGE: 'engineers.intake.category.LANGUAGE',
  FRAMEWORK: 'engineers.intake.category.FRAMEWORK',
  DATABASE: 'engineers.intake.category.DATABASE',
  CLOUD: 'engineers.intake.category.CLOUD',
  INFRA: 'engineers.intake.category.INFRA',
  AI: 'engineers.intake.category.AI',
  PROCESS: 'engineers.intake.category.PROCESS',
  SECURITY: 'engineers.intake.category.SECURITY',
  TOOL: 'engineers.intake.category.TOOL',
};

/** 表示の並び（辞書のカテゴリを右カラムで分類するときの順）。 */
export const SKILL_CATEGORY_ORDER: readonly string[] = Object.keys(SKILL_CATEGORY_MESSAGE_KEYS);

export function skillCategoryLabel(category: string): string {
  const key = SKILL_CATEGORY_MESSAGE_KEYS[category];
  return key === undefined ? category : t(key);
}
