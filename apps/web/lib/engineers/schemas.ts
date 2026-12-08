// apps/web/lib/engineers/schemas.ts
// docs/05 §6.4 #16（`POST /api/engineers` / `PATCH /api/engineers/{id}`。`F-008` / `S-007`）の境界検証。
// T-05-01。
//
// 🔴 **`EngineerInput` に `ownerPartnerCompanyId` を含めない**（docs/05 §6.4 #16 / `F-008 AC-2`）。
//    所有パートナーは**登録者の所属**（`ctx.partnerCompanyId`）からだけ決まる。担保は 4 枚:
//      ①本ファイルのスキーマにキーが無い（`AssertNoIsolationKeys` が型で固定する）
//      ②`withApiRoute` の構築時検査（`assertBoundarySchema` → `assertNoIsolationKeys`）が
//        ルート読み込み時に落とす
//      ③Zod の既定（strip）により、body に紛れ込んだ `ownerPartnerCompanyId` は
//        **ハンドラに 1 バイトも届かない**
//      ④RLS の C3（`engineers` の INSERT/UPDATE の `WITH CHECK` が
//        `owner_partner_company_id IS NOT DISTINCT FROM app_partner_id()`）と、
//        `engineers_freeze_owner` トリガ（BEFORE UPDATE で不変）
//    🔴 ③を「400 で弾く」にしない: `.strict()` にすると、未知キーの有無で応答が変わり
//    「このキーには意味がある」ことを外から探れるようになる。必要なのは
//    **値が DB に届かないこと**であり、strip はそれを構造的に満たす。
//
// 🔴 **入力項目は `BR-52` の範囲に限る**（`F-008 AC-1`）。本籍・家族構成・健康情報・信条に
//    あたるキーを 1 つも持たない。`birthDate` は入力に含めない（列があることを理由に入力欄を作らない）。
//    ✅ 2026-12-04（宮田の指示。暫定: Issue #254）: `affiliationLabel`（所属企業名）は、自社台帳の人材の所属が BP の
//    ときだけ #14 / #16 で書ける（ホストだけ。それ以外の所属では `null` を保存する。`work-style-rules.ts`）。
//    従来の扱い（提案の凍結に載り経路 2 で開示される / ゲート PII 層の検査対象 / AI に送る前に伏せる）は変えない。
//
// 🔴 `.refine()` をトップレベルに使わない（`withApiRoute` の `assertBoundarySchema` が
//    `.shape` を読むため。`partner-companies/schemas.ts` と同じ理由）。単価レンジの大小関係や
//    スキルの重複といった**項目をまたぐ検証は `service.ts` 側**で行う（PATCH では既存値と
//    合成しないと判定できないため、そもそも境界では判定しきれない）。
import { z } from 'zod';
import {
  ENGINEER_AVAILABILITIES,
  ENGINEER_SKILL_MODE_DEFAULT,
  ENGINEER_SKILL_MODES,
  REMOTE_MODES,
  ENGINEER_EMPLOYMENT_TYPES,
  ENGINEER_AFFILIATION_KINDS,
  ENGINEER_COMMERCIAL_TIER_MIN,
  ENGINEER_COMMERCIAL_TIER_MAX,
  ENGINEER_GENDERS,
  OFFICE_DAYS_PER_WEEK_MIN,
  OFFICE_DAYS_PER_WEEK_MAX,
} from '@ses/db';
import { PREFECTURE_CODES, YEAR_MONTH_PATTERN, PROJECT_UTILIZATION_BANDS, floorExperienceYears, parseProjectKeywordGroups } from '@ses/domain';
import { assertNoIsolationKeys, type AssertNoIsolationKeys } from '../api/isolation-keys';
import { idCursorPageQuerySchema } from '../api/pagination';
import { checkboxFilter, optionalFilter, optionalListFilter } from '../api/query-filters';
import { ENGINEER_WORK_STYLE_FILTERS } from './work-style-filter';

/** 氏名（社内表示用）。DB は TEXT。過大な入力を境界で止める。 */
const DISPLAY_NAME_MAX_LENGTH = 100;
const PREFERENCE_NOTE_MAX_LENGTH = 1000;
/** ✅ 2026-12-04: 所属企業名（BP）。 */
const AFFILIATION_LABEL_MAX_LENGTH = 100;
/** ✅ 2026-12-02: 公開メモ・内部メモ・経歴サマリ（DB の CHECK `char_length <= 2000` と同じ値）。 */
export const ENGINEER_MEMO_MAX_LENGTH = 2000;
/** ✅ 2026-12-03: 最寄り駅の上限（DB の CHECK と同じ）。 */
export const NEAREST_STATION_MAX_LENGTH = 50;
/** ✅ 2026-12-02: イニシャル（大文字に揃えた後の形。英字・ドット・空白で 1〜10 文字）。 */
// 🔴 頭文字だけを受け付ける（1 文字ずつ `.` か空白で区切る。最大 4 文字。`YY` のような続け書きは `SATO` と区別できないので受け付けない）。`YAMADA` のような
//    名字そのものが社外へ貼る【氏名】行に載らないようにする（コードレビューの指摘。DB の CHECK と同じ式）。
export const ENGINEER_INITIALS_PATTERN = /^[A-Z](?:(?:\. ?| )[A-Z]){0,3}\.?$/;
const CONTACT_EMAIL_MAX_LENGTH = 254;
const CONTACT_PHONE_MAX_LENGTH = 30;
/** 単価（月額・円）。`Decimal(12,2)` の範囲に収める。 */
const UNIT_PRICE_MAX = 99_999_999;
/** 経験年数（`Decimal(4,1)`）。 */
const YEARS_MAX = 99;
/** 1 人あたりのスキル数・新語候補数の上限（1 リクエストの大きさを境界で抑える）。 */
const SKILLS_MAX = 100;
const NEW_SKILL_LABELS_MAX = 20;
const NEW_SKILL_LABEL_MAX_LENGTH = 80;
/** ✅ 2026-12-03: 辞書に無いスキルの上限（DB の CHECK と同じ）。 */
export const FREE_SKILLS_MAX = 50;

/** 電話番号。国内外の表記ゆれを許し、記号だけに制限する（形式の正規化は行わない）。 */
const CONTACT_PHONE_PATTERN = /^[0-9+\-()\s]+$/;

/**
 * 1 件のスキル（`EngineerSkill`）。
 * 🔴 **`skillId` はグローバル辞書（`Skill`）の ID である**（`F-008` 処理② / `F-010`）。
 *    名前（自由入力）でスキルを作れる経路をここに持たない —— 持つと辞書が実質的に
 *    アプリから増やせることになり `F-010 AC-2` に反する。辞書に無い語は
 *    `newSkillLabels`（新語候補の起票）で受ける。
 */
export const engineerSkillInputSchema = z.object({
  skillId: z.uuid(),
  /** ✅ 2026-12-02: 1 年単位（端数は切り捨て。`floorExperienceYears`）。 */
  yearsOfExperience: z.number().min(0).max(YEARS_MAX).transform(floorExperienceYears),
  /** 1..5。`null` = 未設定（`docs/04` §S-007 のレベル列は任意）。 */
  level: z.number().int().min(1).max(5).nullable(),
});

export type EngineerSkillInput = z.infer<typeof engineerSkillInputSchema>;

/** 経験内容の 1 行の上限（docs/05 §6.4「#16 / #16b / #17 の経験内容の決着」の `CareerRowInput`）。 */
const CAREER_ROLE_MAX_LENGTH = 100;
const CAREER_DESCRIPTION_MAX_LENGTH = 2000;
const CAREER_TECHNOLOGIES_MAX_LENGTH = 500;
/** 1 人あたりの経歴の行数上限（1 リクエストの大きさを境界で抑える）。 */
const CAREERS_MAX = 100;

/**
 * 経験内容と従事期間の 1 行（`EngineerCareer`。docs/05 §6.4 `CareerRowInput` / `F-008 AC-5`）。T-09-12。
 *
 * 🔴 `periodFrom` / `periodTo` は `YYYY-MM`。正規表現は `@ses/domain` の `YEAR_MONTH_PATTERN` が唯一の
 *    出所であり、DB の CHECK と同じ式である（docs/05 §3.4.1「実装を 2 本にしない」）。
 * 🔴 `periodTo` の `null` = 継続中。**空文字は 400**（「未入力」と「継続中」を同じ値にしない）。
 * 🔴 `id` は既存行にだけ付く。無いと「編集」と「削除 + 追加」が区別できず監査が嘘になる。
 * 🔴 `periodTo >= periodFrom` の検証は `service.ts`（項目をまたぐ検証はトップレベル `.refine()` に
 *    置けない —— `withApiRoute` の `assertBoundarySchema` が `.shape` を読むため。単価レンジと同じ判断）。
 *    DB の CHECK も同じ条件を持つ（二重防御）。
 * 🔴 `source` / `skillSheetExtractionId` は**入力に無い**。手入力の行は常に `MANUAL` であり、
 *    抽出由来の行は Phase 2 の `#16b`（`apply-extraction`）だけが作る。
 */
export const careerRowInputSchema = z.object({
  id: z.uuid().optional(),
  periodFrom: z.string().regex(YEAR_MONTH_PATTERN),
  periodTo: z.string().regex(YEAR_MONTH_PATTERN).nullable(),
  role: z.string().trim().min(1).max(CAREER_ROLE_MAX_LENGTH),
  description: z.string().trim().min(1).max(CAREER_DESCRIPTION_MAX_LENGTH),
  technologies: z.string().trim().max(CAREER_TECHNOLOGIES_MAX_LENGTH),
});

export type CareerRowInput = z.infer<typeof careerRowInputSchema>;

/**
 * 🔴 項目の定義は 1 か所にまとめ、POST（既定値あり）と PATCH（すべて任意）で**同じ制約**を使う。
 *    2 つのスキーマに同じ制約を書き写すと、片方だけが緩む。
 */
const engineerFields = {
  displayName: z.string().trim().min(1).max(DISPLAY_NAME_MAX_LENGTH),
  availability: z.enum(ENGINEER_AVAILABILITIES),
  /** 稼働可能時期（`@db.Date`）。`YYYY-MM-DD`。 */
  availableFrom: z.iso.date().nullable(),
  utilizationRate: z.number().int().min(0).max(100).nullable(),
  unitPriceMin: z.number().int().min(0).max(UNIT_PRICE_MAX).nullable(),
  unitPriceMax: z.number().int().min(0).max(UNIT_PRICE_MAX).nullable(),
  residencePrefecture: z.enum(PREFECTURE_CODES).nullable(),
  /** ✅ 2026-12-03: 最寄り駅（自由記述）。 */
  nearestStation: z.string().trim().max(NEAREST_STATION_MAX_LENGTH).nullable(),
  /**
   * ✅ 2026-12-03（宮田の指示「名前と経験年数ごと保存する」）: 辞書に無いスキル。指定されたらその集合で置き換える。
   * 同じ名前（全角半角・大文字小文字を無視）を 2 度持たない。名前は新語候補としても起票する（`service.ts`）。
   */
  freeSkills: z
    .array(z.object({
      label: z.string().trim().min(1).max(NEW_SKILL_LABEL_MAX_LENGTH),
      yearsOfExperience: z.number().min(0).max(YEARS_MAX).transform(floorExperienceYears),
    }))
    .max(FREE_SKILLS_MAX)
    .refine((rows) => new Set(rows.map((row) => row.label.normalize('NFKC').toLowerCase())).size === rows.length, { message: 'duplicate' }),
  prefecture: z.enum(PREFECTURE_CODES).nullable(),
  remoteMode: z.enum(REMOTE_MODES).nullable(),
  /** ✅ 2026-12-02: 所属区分（自社プロパー / 自社フリーランス）。 */
  employmentType: z.enum(ENGINEER_EMPLOYMENT_TYPES).nullable(),
  /**
   * ✅ 2026-12-04（宮田の指示）: 本人希望単価（月額・円）。自社フリーランスだけが持つ社内の仕入れ値。
   * 🔴 取引先は送れない / 所属区分がフリーランスでなければ保存しない（`work-style-rules.ts`）。一覧・匿名候補・提案の凍結・AI 入力には載せない。
   */
  desiredUnitPrice: z.number().int().min(0).max(UNIT_PRICE_MAX).nullable(),
  /** ✅ 2026-12-04（暫定: Issue #254）: 所属（自社 / BP）。🔴 ホストの自社人材だけ。所属区分とは独立。 */
  affiliationKind: z.enum(ENGINEER_AFFILIATION_KINDS),
  /** ✅ 2026-12-04（暫定: Issue #254）: 所属企業名（所属が BP のときだけ保存）。 */
  affiliationLabel: z.string().trim().max(AFFILIATION_LABEL_MAX_LENGTH).nullable(),
  /** ✅ 2026-12-04（暫定: Issue #254）: 商流（何社先。所属が BP のときだけ保存）。🔴 社内だけの値。 */
  commercialTier: z.number().int().min(ENGINEER_COMMERCIAL_TIER_MIN).max(ENGINEER_COMMERCIAL_TIER_MAX).nullable(),
  /** ✅ 2026-12-02: 「週○回まで出社可能」の回数（週あたりの出社上限）（`remoteMode = PARTIAL_REMOTE` のときだけ保存する。`service.ts`）。 */
  officeDaysPerWeek: z.number().int().min(OFFICE_DAYS_PER_WEEK_MIN).max(OFFICE_DAYS_PER_WEEK_MAX).nullable(),
  /** 🔴 `BR-52`: 希望条件の自由記述。**営業判断に不要な情報の置き場所にしない**（画面で明示する）。 */
  preferenceNote: z.string().trim().max(PREFERENCE_NOTE_MAX_LENGTH).nullable(),
  /** ✅ 2026-12-02: 公開メモ（社外に伝えてよい内容。コピペ用サマリの【備考】）。🔴 匿名候補・提案の凍結・AI 入力・検索には使わない。 */
  publicMemo: z.string().trim().max(ENGINEER_MEMO_MAX_LENGTH).nullable(),
  /** ✅ 2026-12-02: 内部メモ（社内だけ）。🔴 社外に出る画面・文面には載せない。 */
  internalMemo: z.string().trim().max(ENGINEER_MEMO_MAX_LENGTH).nullable(),
  /** ✅ 2026-12-02: 経歴サマリ（コピペ用サマリの最後に載る要約文）。🔴 匿名候補・提案の凍結・AI 入力・検索には使わない。 */
  careerSummary: z.string().trim().max(ENGINEER_MEMO_MAX_LENGTH).nullable(),
  /**
   * ✅ 2026-12-02: イニシャル（「Y.Y」。英字・ドット・空白で 10 文字まで。大文字に揃える。DB は `VARCHAR(10)`）。
   * 🔴 コピペ用サマリの【氏名】だけに使う。匿名候補・提案の凍結・AI 入力・検索・マッチングには使わない。
   */
  initials: z.string().trim().toUpperCase().regex(ENGINEER_INITIALS_PATTERN).nullable(),
  /** ✅ 2026-12-02: 性別（コピペ用サマリの【氏名】だけに使う。🔴 匿名候補・提案の凍結・AI 入力・検索・マッチングには使わない）。 */
  gender: z.enum(ENGINEER_GENDERS).nullable(),
  contactEmail: z
    .string()
    .trim()
    .toLowerCase()
    .min(1)
    .max(CONTACT_EMAIL_MAX_LENGTH)
    .email()
    .nullable(),
  contactPhone: z
    .string()
    .trim()
    .min(1)
    .max(CONTACT_PHONE_MAX_LENGTH)
    .regex(CONTACT_PHONE_PATTERN)
    .nullable(),
  skills: z.array(engineerSkillInputSchema).max(SKILLS_MAX),
  /** 🔴 辞書に無い表記。**辞書には追加せず** `SkillAlias`（`PROPOSED`）として起票する。 */
  newSkillLabels: z
    .array(z.string().trim().min(1).max(NEW_SKILL_LABEL_MAX_LENGTH))
    .max(NEW_SKILL_LABELS_MAX),
  /**
   * 🔴 T-09-12: 経験内容と従事期間（`EngineerCareer`）。`skills` と同じ「置き換え」であり、送られた集合が
   *    保存後のすべてである（docs/05 §6.4 #16）。**入力の配列順は保存にも表示にも使わない**
   *    （表示順は `period_from DESC → created_at ASC → id ASC` をサーバ側で確定する）。
   */
  careers: z.array(careerRowInputSchema).max(CAREERS_MAX),
} as const;

/** `POST /api/engineers`（#16）の body。🔴 `ownerPartnerCompanyId` を持たない。 */
export const createEngineerBodySchema = z.object({
  displayName: engineerFields.displayName,
  // 🔴 既定は「稼働中」（DB の `@default("WORKING")` と一致させる）。
  availability: engineerFields.availability.default('WORKING'),
  availableFrom: engineerFields.availableFrom.default(null),
  utilizationRate: engineerFields.utilizationRate.optional(),
  unitPriceMin: engineerFields.unitPriceMin.default(null),
  unitPriceMax: engineerFields.unitPriceMax.default(null),
  residencePrefecture: engineerFields.residencePrefecture.optional(),
  nearestStation: engineerFields.nearestStation.optional(),
  freeSkills: engineerFields.freeSkills.optional(),
  prefecture: engineerFields.prefecture.default(null),
  remoteMode: engineerFields.remoteMode.default(null),
  employmentType: engineerFields.employmentType.optional(),
  desiredUnitPrice: engineerFields.desiredUnitPrice.optional(),
  affiliationKind: engineerFields.affiliationKind.optional(),
  affiliationLabel: engineerFields.affiliationLabel.optional(),
  commercialTier: engineerFields.commercialTier.optional(),
  officeDaysPerWeek: engineerFields.officeDaysPerWeek.optional(),
  preferenceNote: engineerFields.preferenceNote.default(null),
  publicMemo: engineerFields.publicMemo.default(null),
  internalMemo: engineerFields.internalMemo.default(null),
  careerSummary: engineerFields.careerSummary.default(null),
  initials: engineerFields.initials.default(null),
  gender: engineerFields.gender.default(null),
  contactEmail: engineerFields.contactEmail.default(null),
  contactPhone: engineerFields.contactPhone.default(null),
  skills: engineerFields.skills.default([]),
  newSkillLabels: engineerFields.newSkillLabels.default([]),
  // 🔴 0 行は正常（`F-008 AC-5`）。既定は `[]` であり、経歴が無いことを理由に登録を拒まない。
  careers: engineerFields.careers.default([]),
  // ✅ 2026-12-03: 経歴サマリを「AIで生成」したときの実行記録（出所の引き継ぎと、同じ入力での再生成の抑止に使う）。
  careerSummaryAiRunId: z.uuid().optional(),
});

export type CreateEngineerBody = z.infer<typeof createEngineerBodySchema>;

export type CreateEngineerBodyIsolationGuard = AssertNoIsolationKeys<CreateEngineerBody>;

assertNoIsolationKeys(Object.keys(createEngineerBodySchema.shape), 'createEngineerBodySchema');

/**
 * `PATCH /api/engineers/{id}`（#16）の body。
 * 🔴 **未指定 = 変更しない**（`null` 指定 = 値を消す、と区別する）。`updateMany` の `data` に
 *    載せる列を「指定された項目だけ」に絞るため、両者を混同させない。
 */
export const updateEngineerBodySchema = z.object({
  displayName: engineerFields.displayName.optional(),
  availability: engineerFields.availability.optional(),
  availableFrom: engineerFields.availableFrom.optional(),
  utilizationRate: engineerFields.utilizationRate.optional(),
  unitPriceMin: engineerFields.unitPriceMin.optional(),
  unitPriceMax: engineerFields.unitPriceMax.optional(),
  residencePrefecture: engineerFields.residencePrefecture.optional(),
  nearestStation: engineerFields.nearestStation.optional(),
  freeSkills: engineerFields.freeSkills.optional(),
  prefecture: engineerFields.prefecture.optional(),
  remoteMode: engineerFields.remoteMode.optional(),
  employmentType: engineerFields.employmentType.optional(),
  desiredUnitPrice: engineerFields.desiredUnitPrice.optional(),
  affiliationKind: engineerFields.affiliationKind.optional(),
  affiliationLabel: engineerFields.affiliationLabel.optional(),
  commercialTier: engineerFields.commercialTier.optional(),
  officeDaysPerWeek: engineerFields.officeDaysPerWeek.optional(),
  preferenceNote: engineerFields.preferenceNote.optional(),
  publicMemo: engineerFields.publicMemo.optional(),
  internalMemo: engineerFields.internalMemo.optional(),
  careerSummary: engineerFields.careerSummary.optional(),
  initials: engineerFields.initials.optional(),
  gender: engineerFields.gender.optional(),
  contactEmail: engineerFields.contactEmail.optional(),
  contactPhone: engineerFields.contactPhone.optional(),
  /** 🔴 指定されたら**その集合で置き換える**（差分ではない。`service.ts` の注記を参照）。 */
  skills: engineerFields.skills.optional(),
  newSkillLabels: engineerFields.newSkillLabels.optional(),
  /**
   * 🔴 T-09-12: **未指定（キー自体が無い）は経歴を変更しない。`[]` は「全行を削除する」である**
   *    （`undefined` と `[]` を区別する。docs/05 §6.4 #16）。
   */
  careers: engineerFields.careers.optional(),
});

export type UpdateEngineerBody = z.infer<typeof updateEngineerBodySchema>;

export type UpdateEngineerBodyIsolationGuard = AssertNoIsolationKeys<UpdateEngineerBody>;

assertNoIsolationKeys(Object.keys(updateEngineerBodySchema.shape), 'updateEngineerBodySchema');

/** フリーワード（`docs/04` §S-005 の検索条件）。過大な入力を境界で止める。 */
const FREE_WORD_MAX_LENGTH = 200;
/** 1 回の検索で指定できるスキルの数（AND のときスキル数だけ副問い合わせが増えるため上限を置く）。 */
const SKILL_FILTER_MAX = 20;

/**
 * スキル条件の組み合わせ（`docs/02` `F-009` 入力「スキル（複数・AND / OR）」）。
 *
 * 🔴 **T-06-05 で値の出所を `@ses/db`（`packages/db/src/search/engineers.ts`）へ移した。**
 *    述語を組み立てる側が値集合を持つ形にそろえるためである（`ENGINEER_AVAILABILITIES` /
 *    `REMOTE_MODES` と同じ扱い）。ここでは **API 境界の語彙としての入口**を保つために
 *    re-export だけを行う —— 画面と `list-rows.ts` の import 先を変えないための措置であり、
 *    **定義は 1 か所しかない**。
 */
export { ENGINEER_SKILL_MODE_DEFAULT, ENGINEER_SKILL_MODES };
export type { EngineerSkillMode } from '@ses/db';

/**
 * `GET /api/engineers`（#15。`F-009` / `S-005`）の query。T-06-04（検索条件）。
 *
 * 🔴 **docs/05 §6.4 #15 の列挙と 1 対 1 である**（T-05-09 の骨格は `cursor` / `limit` だけだった）。
 *    差分は 2 つあり、どちらも docs/05 §6.4「#15 の実装の決着（T-06-04）」に記録した:
 *      - **`ownership` を置かない** …… `engineers` の RLS（C3 OWNER_SCOPED）により、母集団の
 *        所属区分は**実行者の文脈と必ず一致する**（ホスト文脈は `owner_partner_company_id IS NULL`
 *        の行だけ、パートナー文脈は自社の行だけ）。したがってこの条件は「全件」か「0 件」しか
 *        返さず、**絞り込みとして意味を持たない**。🔴 意味を持たせようとすると `where` に
 *        `owner_partner_company_id` を書くことになり、「境界の判断がアプリの条件式に移る」
 *        （`CLAUDE.md` §3.1）。所属区分が条件として意味を持つのは、匿名候補
 *        （`AnonymousCandidateView`）が混ざる **SP-08** からである。
 *      - **`skillMode` を足した** …… `docs/02` `F-009` 入力の「スキル（複数・**AND / OR**）」を
 *        表す手段が #15 の列挙に無かった（キーが無いと AND / OR を選べない）。
 * 🔴 ここに**受け取って捨てるキーを書かない**（`skill_sheets.note` / `originAssignmentId` と
 *    同じ判断。docs/05 §6.4 #19 / #26）。宣言だけしておくと、指定しても効かない条件が
 *    「効いているように見える」状態になり、利用者からは絞り込みの不具合と区別できない。
 * 🔴 **`onlyInTime` / `onlyCommutable` は既定オフ**（`F-009 AC-5` / `docs/02` A-03）。
 *    オフのとき、稼働可能時期が遅い候補・勤務地が合わない候補は**一覧から消えず**、
 *    並びで後ろに回る（`@ses/db` の `search/engineers.ts` の「適合」）。
 * 🔴 `cursor` は**行の ID**（`uuid(7)`）である。`idCursorPageQuerySchema` を使うのは、
 *    UUID でない値を Prisma の `cursor: { id }` に渡すと 500 になるため（`pagination.ts` の注記）。
 * 🔴 分離キーを持たない（`AssertNoIsolationKeys`）。母集団は RLS の C3 が決める。
 */
/**
 * 🔴 検索条件の項目（`F-009` の入力）。**`S-005`（#15）と `S-016`（#30。T-08-05）で 1 つの定義を共有する**
 *    —— 同じ名前の条件が画面ごとに別の制約・別の意味を持つ状態を作らない。ページング
 *    （`cursor` / `limit`）は含めない（`S-005` は行 ID、`S-016` は並びのキーで形が違う）。
 */
export const engineerSearchCriteriaFields = {
  /** スキル（グローバル辞書の ID。複数可）。 */
  skills: optionalListFilter(z.array(z.uuid()).min(1).max(SKILL_FILTER_MAX)),
  /** 🔴 既定は `AND`（上記）。`skills` が 1 件以下のときは結果に影響しない。 */
  skillMode: optionalFilter(z.enum(ENGINEER_SKILL_MODES)).default(ENGINEER_SKILL_MODE_DEFAULT),
  /**
   * 経験年数の下限。
   * 🔴 **1 人あたりの集約値の定義は「登録されたスキルの経験年数の最大値」**である
   *    （docs/05 §6.4「#15 の実装の決着（T-06-04）」で決着。`S-006` の基本情報が保留していた
   *    集約の定義もこれに揃える）。`skills` を指定した場合は**そのスキルの経験年数**を見る
   *    （評価の詳細は `@ses/db` の `search/engineers.ts`）。
   */
  yearsMin: optionalFilter(z.coerce.number().min(0).max(YEARS_MAX).transform(floorExperienceYears)),
  /** 単価レンジ（月額・円）。🔴 台帳のレンジとの**重なり**で判定する（`search.ts`）。 */
  priceMin: optionalFilter(z.coerce.number().int().min(0).max(UNIT_PRICE_MAX)),
  priceMax: optionalFilter(z.coerce.number().int().min(0).max(UNIT_PRICE_MAX)),
  /** 稼働可能時期（`YYYY-MM-DD`）。「この日までに稼働できる」。🔴 ソフト条件（`onlyInTime`）。 */
  availableBy: optionalFilter(z.iso.date()),
  /** 勤務地（都道府県）。🔴 ソフト条件（`onlyCommutable`）。 */
  prefecture: optionalFilter(z.enum(PREFECTURE_CODES)),
  /** リモート可否。🔴 こちらは**ハード条件**である（`search.ts` の注記）。 */
  remote: optionalFilter(z.enum(REMOTE_MODES)),
  availability: optionalFilter(z.enum(ENGINEER_AVAILABILITIES)),
  /** フリーワード（氏名・希望条件を対象にする。`@ses/db` の `search/engineers.ts`）。 */
  q: optionalFilter(z.string().trim().min(1).max(FREE_WORD_MAX_LENGTH)),
  /** 🔴 既定オフ（`F-009 AC-5`）。「開始日に間に合う人だけ」。 */
  onlyInTime: checkboxFilter(),
  /** 🔴 既定オフ（`F-009 AC-5`）。「通勤可能な人だけ」。 */
  onlyCommutable: checkboxFilter(),
} as const;

export const engineerKeywordGroupsFilter = optionalFilter(z.string().max(4000).refine((value) => {
    try { return parseProjectKeywordGroups(JSON.parse(value)) !== null; } catch { return false; }
  }).transform((value) => JSON.stringify(parseProjectKeywordGroups(JSON.parse(value))?.filter((group) => group.terms.length))));

/**
 * ✅ 2026-12-02: スキルごとの経験年数の下限（`<skillId>:<年数>`。`S-005` の「経験年数を指定する」）。
 * 🔴 `S-005` の一覧だけが受け取る（`S-016` の候補検索〔匿名候補を含む〕の条件は変えない）。
 * 🔴 `skills` に含まれないスキルの値は `@ses/db` の述語が捨てる。
 */
export const engineerSkillYearsFilter = optionalListFilter(
  z.array(
    z.string().max(64).refine((value) => {
      const split = value.lastIndexOf(':');
      if (split <= 0) return false;
      const years = value.slice(split + 1);
      return z.uuid().safeParse(value.slice(0, split)).success
        && /^\d{1,2}(\.\d)?$/.test(years) && Number(years) <= YEARS_MAX;
    }),
  ).min(1).max(SKILL_FILTER_MAX),
);

export const engineerListQuerySchema = idCursorPageQuerySchema.extend({
  ...engineerSearchCriteriaFields,
  skillYears: engineerSkillYearsFilter,
  // ✅ 2026-12-02: 勤務形態（常駐可 / 週N回以上出社可能 / フルリモート）。`S-005` の画面だけが受け取る（`work-style-filter.ts`）。
  workStyle: optionalFilter(z.enum(ENGINEER_WORK_STYLE_FILTERS)),
  keywordGroups: engineerKeywordGroupsFilter,
  residencePrefecture: optionalFilter(z.enum(PREFECTURE_CODES)),
  utilizationBand: optionalFilter(z.enum(PROJECT_UTILIZATION_BANDS)),
});

export type EngineerListQuery = z.infer<typeof engineerListQuerySchema>;

export type EngineerListQueryIsolationGuard = AssertNoIsolationKeys<EngineerListQuery>;

assertNoIsolationKeys(Object.keys(engineerListQuerySchema.shape), 'engineerListQuerySchema');

/**
 * `PATCH /api/engineers/{id}` の path params。
 * 🔴 `id` は**操作対象の指定**であって実行者のスコープではない。母集団は RLS の C3 が決め、
 *    境界外の ID は 404 になる（docs/05 §4.8「見えない ＝ 存在しない」）。
 */
export const engineerParamsSchema = z.object({ id: z.uuid() });

export type EngineerParams = z.infer<typeof engineerParamsSchema>;

export type EngineerParamsIsolationGuard = AssertNoIsolationKeys<EngineerParams>;

assertNoIsolationKeys(Object.keys(engineerParamsSchema.shape), 'engineerParamsSchema');

/**
 * ✅ 2026-12-02: `POST /api/engineers/{id}/career-summary-draft`（経歴サマリの AI 下書きの採用・破棄・再作成の依頼）。
 * 🔴 本文を受け取らない（採用は DB にある下書きをそのまま写す。画面で見ていた下書きは生成日時で照合する）。
 */
// ⚠️ `withApiRoute` は body にオブジェクトスキーマを求める（分離キーの検査のため）ので判別共用体にしない。
//    採用・破棄では `generatedAt` を必須、再作成では禁止にする（`superRefine`）。
export const careerSummaryDraftBodySchema = z
  .object({
    operation: z.enum(['ADOPT', 'DISCARD', 'REQUEST']),
    generatedAt: z.iso.datetime({ offset: true }).optional(),
  })
  .strict()
  .superRefine((value, issue) => {
    const needsGeneratedAt = value.operation !== 'REQUEST';
    if (needsGeneratedAt !== (value.generatedAt !== undefined)) {
      issue.addIssue({ code: 'custom', path: ['generatedAt'], message: needsGeneratedAt ? '生成日時が必要です' : '生成日時は指定できません' });
    }
  });
export type CareerSummaryDraftBody = z.infer<typeof careerSummaryDraftBodySchema>;
assertNoIsolationKeys(Object.keys(careerSummaryDraftBodySchema.shape), 'careerSummaryDraftBodySchema');
