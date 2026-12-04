// apps/web/lib/engineers/service.ts
// エンジニア台帳の登録・編集（docs/05 §6.4 #16。`F-008` / `S-007`）。T-05-01。
//
// 🔴 **所有パートナー（`owner_partner_company_id`）は `ctx.partnerCompanyId` からしか決まらない**
//    （`F-008 AC-2` / `CLAUDE.md` §3.1）。リクエスト入力に現れる余地が無いことは
//    `schemas.ts` の 4 枚の担保が固定し、ここは ctx の値をそのまま渡すだけである。
//    🔴 **`update` の `data` にはこの列を 1 度も載せない** —— 載せなくても DB 側の
//    `engineers_freeze_owner`（BEFORE UPDATE で不変。migration 20260903070000）が
//    変更を拒否するが、アプリ側でも「そもそも書かない」形にしておく。
//
// 🔴 本モジュールは Next.js / Auth.js に依存しない（`@ses/db` のみ）。結合テストがサーバを
//    立てずに同じ経路を実行できるようにするため（`partner-companies/service.ts` と同じ方針）。
//
// 🔴 スキルは **`F-010` の辞書（`Skill`）から選ぶ**。辞書に無い表記は `SkillAlias` の
//    新語候補（`PROPOSED`）として起票するだけで、**辞書には 1 行も足さない**（`F-010 AC-1` /
//    `AC-2`）。辞書表そのものへの書き込み権限は `app_tenant` に無い
//    （migration 20260906000000 は `GRANT SELECT` のみ）。
import { readFreeSkills, type EngineerFreeSkill } from './free-skills';
import {
  CAREER_SUMMARY_DRAFT_VIEW_SELECT,
  linkIntakeCareerSummaryIn,
  toCareerSummaryDraftView,
  withTenant,
  writeAuditLog,
  type AuthenticatedTenantCtx,
  type CareerSummaryDraftView,
  type EngineerAvailability,
  type RemoteMode,
  type EngineerAffiliationKind,
  type EngineerEmploymentType,
  type EngineerGender,
} from '@ses/db';
import type { PrefectureCode } from '@ses/domain';
import { NotFoundError, ValidationError } from '../api/errors';
import {
  affiliationKindForCreate,
  assertHostOnlyEngineerFields,
  conditionalFieldForCreate,
  conditionalFieldForUpdate,
  employmentTypeForCreate,
  employmentTypeForUpdate,
  officeDaysToStore,
} from './work-style-rules';
// 🔴 T-06-01: `decimalToNumber` / `toIsoDay` はこのファイルにあったが、案件側
//    （`lib/projects/service.ts`）も同じ変換を要するため `lib/format/db-values.ts` へ移した。
//    「エンジニアのサービスから案件のサービスが import する」形にすると、機能モジュール間に
//    意味の無い依存が生まれるため（re-export も置かない —— 入口が 2 つあると片方だけが残る）。
import { decimalToNumber, toDateOnly, toDateOnlyString } from '../format/db-values';
// 🔴 T-09-12: 経歴の読み書き。同じトランザクションの内側で呼ぶ（別 API にしない。`careers.ts` の注記）。
import { readEngineerCareers, replaceEngineerCareers, type CareerRowView } from './careers';
import { planCareerSummaryOnSave, type CareerSummaryPlan } from './career-summary';
import type { CreateEngineerBody, EngineerSkillInput, UpdateEngineerBody } from './schemas';

/**
 * docs/05 §16.1 の `*.create` / `*.update` と `engineer.view`（`BR-27` の 11 種）。
 * 🔴 独自の action 名を作らない（`S-041` の操作種別フィルタは接尾辞一致であり、
 *    `engineer.register` のような名前を作ると**記録されているのに検索で出てこない**）。
 */
export const ENGINEER_AUDIT_ACTIONS = {
  create: 'engineer.create',
  update: 'engineer.update',
  /**
   * 🔴 `BR-27` / `F-008 AC-4`。**詳細（`S-006` / `#17`）も編集フォーム（`S-007`）も同じ action** で
   *    記録する（T-05-02）。経路の違いは `summary.via` にだけ残す —— `engineer.detail_view` の
   *    ような別 action を作ると `S-041` の操作種別フィルタから漏れ、**記録されているのに
   *    検索で出てこない**（docs/05 §16.1 の `partner_company.suspend` と同じ轍）。
   */
  view: 'engineer.view',
} as const;

/**
 * `engineer.view` の `summary.via`（🔴 PII を載せないため、残すのは経路の区別だけ）。
 *
 * 🔴 **詳細を開いてから編集を開けば 2 件記録される。これは重複ではなく別々の閲覧である**
 *    （`CLAUDE.md` §3.5「誰の経歴を、誰が、いつ見たか」）。片方を抑止すると、どちらの経路で
 *    PII に到達したのかが後から追えなくなる。
 */
export const ENGINEER_VIEW_VIA = {
  /** `S-006` エンジニア詳細（`#17` / 画面の直接読み取りのどちらも同じ値）。 */
  detail: 'DETAIL',
  /** `S-007` 編集フォームの初期値読み取り。 */
  editForm: 'EDIT_FORM',
  /**
   * 🔴 T-05-06: `S-008`（スキルシートの取込と版管理）の読み取り。
   *
   * この画面は**氏名を出す**（誰のスキルシートかを取り違えないため。docs/04 §S-008 のパンくず）。
   * 氏名は `CLAUDE.md` §3.5 が「誰の経歴を、誰が、いつ見たか」を記録せよと定める対象そのもの
   * であり、詳細（`DETAIL`）・編集（`EDIT_FORM`）と**同じ扱い**にする。
   * ⚠️ これは `skill_sheet.view`（版の**中身**の閲覧。#21。T-05-07）とは別物である ——
   *    版の一覧はメタデータ（版・日時・スキャン状態）であって本文ではない。
   */
  skillSheets: 'SKILL_SHEETS',
  /**
   * 🔴 T-12-16: #46b `GET /api/proposals/{id}/snapshot-diff`（`S-006` セクション 5）。凍結情報と並べるために
   *    **台帳の現在値（氏名・スキル・経歴）を読み直す**ので「エンジニア詳細の閲覧」である（docs/05 §6.5
   *    「#46b の境界と記録の確定」）。`S-006` から開くと `DETAIL` と `SNAPSHOT_DIFF` の 2 行が残るが、
   *    #46b は API として直接叩けるため画面側の記録では足りない。
   */
  snapshotDiff: 'SNAPSHOT_DIFF',
} as const;

export type EngineerViewVia = (typeof ENGINEER_VIEW_VIA)[keyof typeof ENGINEER_VIEW_VIA];

/** 台帳の所属区分（`S-007` セクション 1 の読み取り専用表示）。 */
export type EngineerOwnership = 'HOST' | 'PARTNER';

export type EngineerSkillView = {
  readonly skillId: string;
  readonly name: string;
  readonly yearsOfExperience: number;
  readonly level: number | null;
  /** ✅ 2026-12-04: 辞書のカテゴリ（`S-006` の右カラムでスキルを分類して出す。グローバル辞書の値）。 */
  readonly category?: string;
};

/**
 * `S-006`（詳細）と `S-007`（編集）が共通で出す項目（docs/05 §6.4 #17 の `OwnEngineerDetailView`）。
 * 🔴 `docs/05` §3.4 の列をすべて出さない —— `birthDate` / `city` は
 *    どちらの画面の項目でもない（`BR-52` / `F-008 AC-1`）ため読み出しもしない。
 */
export type EngineerBaseView = {
  readonly id: string;
  readonly displayName: string;
  /** 🔴 読み取り専用（入力欄を持たない。`F-008 AC-2`）。 */
  readonly ownership: EngineerOwnership;
  readonly availability: EngineerAvailability;
  /** `YYYY-MM-DD` または `null`。 */
  readonly availableFrom: string | null;
  readonly utilizationRate?: number | null;
  readonly residencePrefecture?: PrefectureCode | null;
  readonly nearestStation?: string | null;
  /** ✅ 2026-12-03: 辞書に無いスキル（名前と経験年数）。 */
  readonly freeSkills?: readonly EngineerFreeSkill[];
  readonly unitPriceMin: number | null;
  readonly unitPriceMax: number | null;
  readonly prefecture: PrefectureCode | null;
  readonly remoteMode: RemoteMode | null;
  /** ✅ 2026-12-02: 所属区分（自社プロパー / 自社フリーランス）。 */
  readonly employmentType?: EngineerEmploymentType | null;
  /**
   * ✅ 2026-12-04: 本人希望単価（月額・円。自社フリーランスの社内の仕入れ値）。
   * 🔴 ホストの利用者が自社所属の人材を開いたときだけ非 null（取引先の利用者には値を返さない）。
   *    一覧（#15）・匿名候補・提案の凍結・コピペ用サマリ・AI 入力には載せない。
   */
  readonly desiredUnitPrice?: number | null;
  /**
   * ✅ 2026-12-04（暫定: Issue #254）: 所属（自社 / BP）・所属企業名・商流（何社先）。
   * 🔴 `desiredUnitPrice` と同じく、ホストの利用者が自社所属の人材を開いたときだけ非 null。
   *    所属企業名は提案の凍結（経路 2）には従来どおり載るが、一覧（#15）・匿名候補・コピペ用サマリには載せない。
   */
  readonly affiliationKind?: EngineerAffiliationKind | null;
  readonly affiliationLabel?: string | null;
  readonly commercialTier?: number | null;
  /** ✅ 2026-12-02: 「週○回まで出社可能」の回数。 */
  readonly officeDaysPerWeek?: number | null;
  readonly preferenceNote: string | null;
  /** ✅ 2026-12-02: 公開メモ（社外に伝えてよい内容）。🔴 匿名候補・提案の凍結・AI 入力には載せない。 */
  readonly publicMemo?: string | null;
  /** ✅ 2026-12-02: 内部メモ（社内だけ）。 */
  readonly internalMemo?: string | null;
  /** ✅ 2026-12-02: 経歴サマリ（コピペ用サマリの最後の節）。🔴 匿名候補・提案の凍結・AI 入力には載せない。 */
  readonly careerSummary?: string | null;
  /** ✅ 2026-12-02: イニシャル・性別（コピペ用サマリの【氏名】だけ）。🔴 匿名候補・提案の凍結・AI 入力には載せない。 */
  readonly initials?: string | null;
  readonly gender?: EngineerGender | null;
  readonly skills: readonly EngineerSkillView[];
  /**
   * 🔴 T-09-12: 経験内容と従事期間（docs/05 §6.4 #17 `careers: CareerRowView[]`）。**配列順 = 表示順**
   *    （サーバ側で確定済み。画面はソートし直さない）。0 行は `[]`（`null` にしない）。
   */
  readonly careers: readonly CareerRowView[];
};

/**
 * `GET /api/engineers/{id}`（docs/05 §6.4 #17）と `S-006` の応答。
 *
 * 🔴 **連絡先（`contactEmail` / `contactPhone`）を含めない。** `docs/04` §S-006 のセクション 2
 *    （基本情報）に連絡先は無く、提案の可否を判断するのに要らない。**画面が出さない PII を
 *    API が返す状態を作らない**（返せば、詳細を開くだけで連絡先が経路に載る）。連絡先を
 *    読めるのは登録・編集の経路（`S-007` / `EngineerEditView`）だけである。
 */
export type EngineerDetailView = EngineerBaseView & {
  /**
   * ✅ 2026-12-04: 登録・最終更新の日時（ISO 8601）。`S-006` の活動履歴（「人材を登録」「人材情報を更新」）に使う。
   *    🔴 誰が更新したかは持たない（監査ログを人材単位で読み出す経路は作らない）。
   */
  readonly createdAt?: string;
  readonly updatedAt?: string;
};

/** `S-007`（編集）が必要とする項目。詳細に連絡先を足したもの。 */
export type EngineerEditView = EngineerBaseView & {
  readonly contactEmail: string | null;
  readonly contactPhone: string | null;
  /**
   * ✅ 2026-12-02: 経歴サマリの AI 下書き（`S-007` だけ）。🔴 ホストの利用者が自社所属の人材を開いたときだけ非 null。
   * 詳細（#17）・一覧（#15）・匿名候補・提案の凍結には載せない。
   */
  readonly careerSummaryDraft: CareerSummaryDraftView | null;
};

/** 監査ログに残す実行環境（`withApiRoute` の `audit` と同じ値。画面経路は自前で渡す）。 */
export type EngineerViewMeta = {
  readonly ipAddress: string | null;
};

/**
 * 🔴 T-12-16: `engineer.view` の `summary` に**経路の区別に加えて**残す参照（docs/05 §6.5「#46b の境界と記録の確定」）。
 *    `proposalId` は #46b（`via='SNAPSHOT_DIFF'`）だけが渡す。🔴 氏名・単価・所属・差分の判定をここに足さない（§16.2）。
 *    `AUDIT_DETAIL_ALLOWLIST` の `engineer.view` に `proposalId` は無いので `S-041` の詳細には出ない（記録には残る）。
 */
export type EngineerViewDetail = {
  readonly proposalId?: string;
};

/**
 * `#16` の応答（docs/05 §6.4 #16 `{ id, careers: CareerRowView[] }`。T-09-12）。
 * 🔴 保存後の**確定した並び**をそのまま返す（画面が保存直後に並び替え後の表示へ揃えられるように）。
 */
export type EngineerSaveResult = {
  readonly id: string;
  readonly careers: readonly CareerRowView[];
};

/**
 * ✅ 2026-12-02: 保存の結果と、コミット後に積む経歴サマリの AI 下書きのジョブ（積まないなら `null`）。
 * 🔴 `careerSummaryPlan` は応答に載せない（ルートは `saved` だけを返す）。
 */
export type EngineerSaveOutcome = {
  readonly saved: EngineerSaveResult;
  readonly careerSummaryPlan: CareerSummaryPlan | null;
};

/**
 * 🔴 単価レンジの大小関係（`docs/04` §S-007 の 2 値入力）。
 *    境界の Zod ではなくここで見る理由は 2 つ: ①`.refine()` をトップレベルに使えない
 *    （`withApiRoute` の構築時検査が `.shape` を読む）②PATCH は**既存値と合成**しないと
 *    判定できない（片方だけ更新できるため）。
 */
function assertUnitPriceRange(min: number | null, max: number | null): void {
  if (min !== null && max !== null && min > max) {
    throw new ValidationError(['body.unitPriceMax']);
  }
}

/**
 * 入力のスキル集合を検証して返す。
 * 🔴 同じ `skillId` が 2 回現れたら**黙って畳まずに 400 にする**（後勝ちで畳むと、
 *    利用者が入力した経験年数の片方が理由なく消える。`EngineerSkill` の
 *    `@@unique([tenantId, engineerId, skillId])` にも当たる）。
 */
function normalizeSkills(skills: readonly EngineerSkillInput[]): readonly EngineerSkillInput[] {
  const seen = new Set<string>();
  for (const skill of skills) {
    if (seen.has(skill.skillId)) throw new ValidationError(['body.skills']);
    seen.add(skill.skillId);
  }
  return skills;
}

/** `withTenant` が `fn` に渡すクライアントのうち、本モジュールが使うデリゲートだけ。 */
type EngineerDb = Parameters<Parameters<typeof withTenant<void>>[1]>[0];

/**
 * 🔴 指定された `skillId` が**グローバル辞書に実在すること**を確かめる（`F-008` 処理②）。
 *    実在しない ID を許すと、FK 違反が 500 になって「入力の誤り」が障害に見える。
 *    `Skill` は射程外の 4 表であり第 2 防御の注入対象外だが、`GRANT` は `SELECT` だけである。
 */
async function assertSkillsExist(
  db: EngineerDb,
  skills: readonly EngineerSkillInput[],
): Promise<void> {
  if (skills.length === 0) return;
  const ids = skills.map((skill) => skill.skillId);
  const found = await db.skill.findMany({ where: { id: { in: ids } }, select: { id: true } });
  if (found.length !== ids.length) throw new ValidationError(['body.skills']);
}

function skillRows(
  ctx: AuthenticatedTenantCtx,
  engineerId: string,
  skills: readonly EngineerSkillInput[],
) {
  return skills.map((skill) => ({
    // 🔴 テナントキーは第 2 防御が確定させるが、Prisma の型が必須列として要求するため明示する。
    tenantId: ctx.tenantId,
    // 🔴 `ownerPartnerCompanyId` を**渡さない**。`engineer_skills_inherit_owner` トリガが
    //    親（`engineers`）の値で必ず上書きする（docs/05 §4.4.1）。ここで計算しない。
    engineerId,
    skillId: skill.skillId,
    yearsOfExperience: skill.yearsOfExperience,
    level: skill.level,
    source: 'MANUAL' as const,
  }));
}

/**
 * 🔴 辞書に無い表記を**新語候補として起票する**（`F-010 AC-1`）。
 *
 * - `status='PROPOSED'` / `skillId=null` で書く。**辞書（`Skill`）には 1 行も足さない。**
 * - すでに同じ表記の `SkillAlias` があれば起票しない。既存にはグローバル別名
 *   （`tenant_id IS NULL`）も含む —— 第 2 防御の `COLUMN_WITH_GLOBAL_ROWS` により
 *   読み取りはグローバル行も返す（`F-010 AC-2`）。グローバル行と `@@unique([tenantId, alias])`
 *   は衝突しない（NULL は一意制約で重複扱いにならない）ため、この事前照合が無いと
 *   「すでに正規化できる表記」を候補として二重に積むことになる。
 * - パートナー所属の利用者も起票できる（`F-010 AC-1`「パートナーは起票のみ」）。
 *   採否（`ACCEPT` / `REJECT`）は T-05-03 の `#24` が扱う。
 */
async function proposeSkillAliases(
  db: EngineerDb,
  ctx: AuthenticatedTenantCtx,
  labels: readonly string[],
): Promise<number> {
  const unique = [...new Set(labels)];
  if (unique.length === 0) return 0;

  const existing = await db.skillAlias.findMany({
    where: { alias: { in: unique } },
    select: { alias: true },
  });
  const known = new Set(existing.map((row) => row.alias));
  const rows = unique
    .filter((alias) => !known.has(alias))
    .map((alias) => ({
      tenantId: ctx.tenantId,
      alias,
      skillId: null,
      status: 'PROPOSED' as const,
      origin: 'HUMAN' as const,
      proposedBy: ctx.userId,
    }));
  if (rows.length === 0) return 0;

  // 🔴 `createMany`（`RETURNING` を伴わない）。同時実行で同じ表記が入っても
  //    `@@unique([tenantId, alias])` により 1 行に収束させる（起票の重複を失敗にしない）。
  const created = await db.skillAlias.createMany({ data: rows, skipDuplicates: true });
  return created.count;
}

/** ✅ 2026-12-03: 空の自由記述は保存しない（`null`）。 */
function emptyToNullText(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/** 🔴 #16 PATCH で自社人材だけが持つ項目（取引先の利用者・取引先の人材からは受け付けない）。 */
const HOST_ONLY_UPDATE_FIELDS = [
  'residencePrefecture',
  'nearestStation',
  'employmentType',
  'affiliationKind',
  'affiliationLabel',
  'commercialTier',
  'desiredUnitPrice',
] as const;
/** 🔴 #16 POST で取引先の利用者から受け付けない項目（在住・最寄り駅は従来どおり受け付ける）。 */
const HOST_ONLY_CREATE_FIELDS = ['affiliationKind', 'affiliationLabel', 'commercialTier', 'desiredUnitPrice'] as const;

/**
 * `POST /api/engineers`（#16）。
 *
 * 🔴 監査は `withApiRoute` の `audit` オプション（`engineer.create`）が**ハンドラの前に**書く
 *    （docs/05 §6.1 / §16.1）。記録に失敗したらこの関数は呼ばれない。
 */
export async function createEngineer(
  ctx: AuthenticatedTenantCtx,
  input: CreateEngineerBody,
  meta: EngineerViewMeta,
): Promise<EngineerSaveOutcome> {
  assertUnitPriceRange(input.unitPriceMin, input.unitPriceMax);
  const skills = normalizeSkills(input.skills);
  // 🔴 所属・所属企業名・商流・本人希望単価は自社人材だけ（取引先の利用者が登録する人材は取引先所属になる）。
  assertHostOnlyEngineerFields(
    { partnerCompanyId: ctx.partnerCompanyId, ownerPartnerCompanyId: ctx.partnerCompanyId },
    input,
    HOST_ONLY_CREATE_FIELDS,
  );
  const employmentType = employmentTypeForCreate(ctx.partnerCompanyId, input.employmentType);
  const affiliationKind = affiliationKindForCreate(input.affiliationKind);

  return withTenant(ctx, async (db) => {
    await assertSkillsExist(db, skills);

    const created = await db.engineer.create({
      data: {
        tenantId: ctx.tenantId,
        // 🔴 `F-008 AC-2` の中心。**ここが唯一の出所**である（リクエスト入力ではない）。
        //    ホスト所属なら `null`、パートナー所属なら自社 ID になる。
        //    RLS の C3（`WITH CHECK` が `IS NOT DISTINCT FROM app_partner_id()`）が
        //    別の値での INSERT を DB 側でも拒否する（二重防御）。
        ownerPartnerCompanyId: ctx.partnerCompanyId,
        displayName: input.displayName,
        availability: input.availability,
        availableFrom: toDateOnly(input.availableFrom),
        utilizationRate: input.utilizationRate ?? null,
        residencePrefecture: input.residencePrefecture ?? null,
        nearestStation: emptyToNullText(input.nearestStation),
        freeSkills: input.freeSkills ?? [],
        unitPriceMin: input.unitPriceMin,
        unitPriceMax: input.unitPriceMax,
        prefecture: input.prefecture,
        remoteMode: input.remoteMode,
        // 🔴 自社人材は必ず 2 値のどちらか / 取引先は持たない（`work-style-rules.ts`）。
        employmentType,
        // ✅ 2026-12-04: 本人希望単価は自社フリーランスのときだけ保存する（`work-style-rules.ts`）。
        desiredUnitPrice: conditionalFieldForCreate(employmentType === 'FREELANCE', input.desiredUnitPrice),
        // ✅ 2026-12-04（暫定: Issue #254）: 所属企業名・商流は所属が BP のときだけ保存する。
        affiliationKind,
        affiliationLabel: conditionalFieldForCreate(affiliationKind === 'BP', emptyToNullText(input.affiliationLabel)),
        commercialTier: conditionalFieldForCreate(affiliationKind === 'BP', input.commercialTier),
        // 🔴 回数は「週○回まで出社可能」のときだけ意味を持つ（それ以外では保存しない）。
        officeDaysPerWeek: officeDaysToStore(input.remoteMode, input.officeDaysPerWeek),
        preferenceNote: input.preferenceNote,
        publicMemo: input.publicMemo,
        internalMemo: input.internalMemo,
        careerSummary: input.careerSummary,
        initials: input.initials,
        gender: input.gender,
        contactEmail: input.contactEmail,
        contactPhone: input.contactPhone,
      },
      select: { id: true },
    });

    if (skills.length > 0) {
      await db.engineerSkill.createMany({ data: skillRows(ctx, created.id, skills) });
    }
    // ✅ 2026-12-03: 辞書に無いスキルの名前も新語候補として起票する（管理者が辞書に加えられるように）。
    await proposeSkillAliases(db, ctx, [...input.newSkillLabels, ...(input.freeSkills ?? []).map((skill) => skill.label)]);
    // 🔴 T-09-12: 経歴は同じトランザクションで書き、行ごとの `engineer_career.create` を残す。
    //    0 行なら何も書かず `[]` を返す（0 行は正常。`F-008 AC-5`）。
    const careers = await replaceEngineerCareers(db, ctx, created.id, input.careers, meta);
    // ✅ 2026-12-03: 登録画面の「AIで生成」の文を結び付ける（出所を残し、同じ入力の自動生成をもう一度走らせない）。
    if (input.careerSummaryAiRunId !== undefined && ctx.partnerCompanyId === null) {
      await linkIntakeCareerSummaryIn(db, {
        engineerId: created.id,
        requestedBy: ctx.userId,
        runId: input.careerSummaryAiRunId,
        careerSummary: input.careerSummary ?? '',
        now: new Date(),
      });
    }
    const careerSummaryPlan = await planCareerSummaryOnSave(db, ctx, created.id);

    return { saved: { id: created.id, careers }, careerSummaryPlan };
  });
}

/**
 * `PATCH /api/engineers/{id}`（#16）。
 *
 * 🔴 `update` ではなく `updateMany` を使う（`settings/organization.ts` / `partner-companies` と
 *    同じ理由）。スコープは第 2 防御が注入した `where` と RLS が決め、アプリは `id` 以外の
 *    条件を書かない。更新が 0 件なら 404（境界外と不存在を区別しない。docs/05 §4.8）。
 *
 * 🔴 `skills` を指定したときは**その集合で置き換える**（差分適用にしない）。`S-007` は
 *    スキル表を丸ごと編集する画面であり、差分にすると「画面から消した行が消えない」ずれが出る。
 */
export async function updateEngineer(
  ctx: AuthenticatedTenantCtx,
  id: string,
  patch: UpdateEngineerBody,
  meta: EngineerViewMeta,
): Promise<EngineerSaveOutcome> {
  const skills = patch.skills === undefined ? undefined : normalizeSkills(patch.skills);

  return withTenant(ctx, async (db) => {
    const current = await db.engineer.findFirst({
      where: { id },
      select: {
        id: true,
        ownerPartnerCompanyId: true,
        employmentType: true,
        affiliationKind: true,
        unitPriceMin: true,
        unitPriceMax: true,
        remoteMode: true,
        officeDaysPerWeek: true,
      },
    });
    if (current === null) throw new NotFoundError();
    const scope = { partnerCompanyId: ctx.partnerCompanyId, ownerPartnerCompanyId: current.ownerPartnerCompanyId };
    // 🔴 在住・最寄り駅・所属区分・所属・所属企業名・商流・本人希望単価は自社人材だけ。
    //    取引先の利用者・取引先の人材には 400（画面が送らないことに頼らない）。
    assertHostOnlyEngineerFields(scope, patch, HOST_ONLY_UPDATE_FIELDS);
    const employmentType = employmentTypeForUpdate(ctx.partnerCompanyId, patch.employmentType);
    // ✅ 2026-12-04: 条件つきの項目は**更新後の値**で判定する（プロパー / 自社に切り替えたら消す）。
    const desiredUnitPrice = conditionalFieldForUpdate(
      { applies: (employmentType ?? current.employmentType) === 'FREELANCE', touched: employmentType !== undefined },
      patch.desiredUnitPrice,
    );
    const affiliationCondition = {
      applies: (patch.affiliationKind ?? current.affiliationKind) === 'BP',
      touched: patch.affiliationKind !== undefined,
    };
    const affiliationLabel = conditionalFieldForUpdate(
      affiliationCondition,
      patch.affiliationLabel === undefined ? undefined : emptyToNullText(patch.affiliationLabel),
    );
    const commercialTier = conditionalFieldForUpdate(affiliationCondition, patch.commercialTier);
    // 🔴 回数は**更新後の勤務形態**で判定する（回数だけの PATCH でも、勤務形態が「週○回まで出社可能」でなければ保存しない）。
    const officeDaysTouched = patch.remoteMode !== undefined || patch.officeDaysPerWeek !== undefined;
    const officeDaysPerWeek = officeDaysToStore(
      patch.remoteMode === undefined ? current.remoteMode : patch.remoteMode,
      patch.officeDaysPerWeek === undefined ? current.officeDaysPerWeek : patch.officeDaysPerWeek,
    );

    // 🔴 単価レンジは**更新後の値**で判定する（片方だけ更新できるため、既存値と合成する）。
    assertUnitPriceRange(
      patch.unitPriceMin === undefined ? decimalToNumber(current.unitPriceMin) : patch.unitPriceMin,
      patch.unitPriceMax === undefined ? decimalToNumber(current.unitPriceMax) : patch.unitPriceMax,
    );
    if (skills !== undefined) await assertSkillsExist(db, skills);

    // 🔴 `data` に載せてよい列の**唯一の一覧**。`ownerPartnerCompanyId` / `tenantId` は
    //    ここに現れない（現れないことをレビューで数えられる形にしておく）。
    const data = {
      ...(patch.displayName === undefined ? {} : { displayName: patch.displayName }),
      ...(patch.availability === undefined ? {} : { availability: patch.availability }),
      ...(patch.availableFrom === undefined
        ? {}
        : { availableFrom: toDateOnly(patch.availableFrom) }),
      ...(patch.utilizationRate === undefined ? {} : { utilizationRate: patch.utilizationRate }),
      ...(patch.residencePrefecture === undefined ? {} : { residencePrefecture: patch.residencePrefecture }),
      ...(patch.nearestStation === undefined ? {} : { nearestStation: emptyToNullText(patch.nearestStation) }),
      ...(patch.freeSkills === undefined ? {} : { freeSkills: patch.freeSkills }),
      ...(patch.unitPriceMin === undefined ? {} : { unitPriceMin: patch.unitPriceMin }),
      ...(patch.unitPriceMax === undefined ? {} : { unitPriceMax: patch.unitPriceMax }),
      ...(patch.prefecture === undefined ? {} : { prefecture: patch.prefecture }),
      ...(patch.remoteMode === undefined ? {} : { remoteMode: patch.remoteMode }),
      ...(employmentType === undefined ? {} : { employmentType }),
      ...(desiredUnitPrice === undefined ? {} : { desiredUnitPrice }),
      ...(patch.affiliationKind === undefined ? {} : { affiliationKind: patch.affiliationKind }),
      ...(affiliationLabel === undefined ? {} : { affiliationLabel }),
      ...(commercialTier === undefined ? {} : { commercialTier }),
      // 🔴 回数は「週○回まで出社可能」のときだけ保存する（勤務形態を変えたら日数を消す）。
      ...(officeDaysTouched ? { officeDaysPerWeek } : {}),
      ...(patch.preferenceNote === undefined ? {} : { preferenceNote: patch.preferenceNote }),
      ...(patch.publicMemo === undefined ? {} : { publicMemo: patch.publicMemo }),
      ...(patch.internalMemo === undefined ? {} : { internalMemo: patch.internalMemo }),
      ...(patch.careerSummary === undefined ? {} : { careerSummary: patch.careerSummary }),
      ...(patch.initials === undefined ? {} : { initials: patch.initials }),
      ...(patch.gender === undefined ? {} : { gender: patch.gender }),
      ...(patch.contactEmail === undefined ? {} : { contactEmail: patch.contactEmail }),
      ...(patch.contactPhone === undefined ? {} : { contactPhone: patch.contactPhone }),
    };

    if (Object.keys(data).length > 0) {
      const updated = await db.engineer.updateMany({ where: { id }, data });
      // 🔴 直前に見えていた行が消えている（並行削除）。0 件を成功にしない。
      if (updated.count !== 1) throw new NotFoundError();
    }

    if (skills !== undefined) {
      await db.engineerSkill.deleteMany({ where: { engineerId: id } });
      if (skills.length > 0) {
        await db.engineerSkill.createMany({ data: skillRows(ctx, id, skills) });
      }
    }
    await proposeSkillAliases(db, ctx, [...(patch.newSkillLabels ?? []), ...(patch.freeSkills ?? []).map((skill) => skill.label)]);
    // 🔴 T-09-12: `careers` が未指定なら経歴を**変更しない**（`undefined` と `[]` を区別する。
    //    `[]` は全行の削除）。指定があれば置き換え、行ごとの監査を同じトランザクションで書く。
    const careers =
      patch.careers === undefined
        ? await readEngineerCareers(db, id)
        : await replaceEngineerCareers(db, ctx, id, patch.careers, meta);
    const careerSummaryPlan = await planCareerSummaryOnSave(db, ctx, id);

    return { saved: { id, careers }, careerSummaryPlan };
  });
}

/**
 * 詳細・編集が共通で読む列（docs/05 §3.4 のうち `BR-52` の範囲だけ）。
 * 🔴 `birthDate` / `city` を**書かない**（読めば、いつか画面に出る）。
 *    ✅ 2026-12-04: `affiliationLabel` はホスト × 自社人材のときだけ応答に載せる（`toEngineerBaseView`）。
 */
const ENGINEER_BASE_SELECT = {
  id: true,
  ownerPartnerCompanyId: true,
  displayName: true,
  availability: true,
  availableFrom: true,
  utilizationRate: true,
  residencePrefecture: true,
  nearestStation: true,
  freeSkills: true,
  unitPriceMin: true,
  unitPriceMax: true,
  prefecture: true,
  remoteMode: true,
  employmentType: true,
  desiredUnitPrice: true,
  affiliationKind: true,
  affiliationLabel: true,
  commercialTier: true,
  officeDaysPerWeek: true,
  preferenceNote: true,
  publicMemo: true,
  internalMemo: true,
  careerSummary: true,
  initials: true,
  gender: true,
} as const;

/**
 * `ENGINEER_BASE_SELECT` が返す行の形。
 * 🔴 `@prisma/client` の生成型を import しない（ESLint が禁じる。`CLAUDE.md` §3.1）ため、
 *    必要な形だけを構造的に書く（`decimalToNumber` が `toString()` だけを要求するのと同じ方針）。
 */
type EngineerBaseRow = {
  readonly id: string;
  readonly ownerPartnerCompanyId: string | null;
  readonly displayName: string;
  readonly availability: string;
  readonly availableFrom: Date | null;
  readonly utilizationRate: number | null;
  readonly residencePrefecture: string | null;
  readonly nearestStation: string | null;
  readonly freeSkills: unknown;
  readonly unitPriceMin: { toString(): string } | null;
  readonly unitPriceMax: { toString(): string } | null;
  readonly prefecture: string | null;
  readonly remoteMode: string | null;
  readonly employmentType: string | null;
  readonly desiredUnitPrice: number | null;
  readonly affiliationKind: string;
  readonly affiliationLabel: string | null;
  readonly commercialTier: number | null;
  readonly officeDaysPerWeek: number | null;
  readonly preferenceNote: string | null;
  readonly publicMemo: string | null;
  readonly internalMemo: string | null;
  readonly careerSummary: string | null;
  readonly initials: string | null;
  readonly gender: string | null;
};

function toEngineerBaseView(
  ctx: AuthenticatedTenantCtx,
  row: EngineerBaseRow,
  skills: readonly EngineerSkillView[],
  careers: readonly CareerRowView[],
): EngineerBaseView {
  const hostOwned = ctx.partnerCompanyId === null && row.ownerPartnerCompanyId === null;
  return {
    id: row.id,
    displayName: row.displayName,
    ownership: row.ownerPartnerCompanyId === null ? 'HOST' : 'PARTNER',
    availability: row.availability as EngineerAvailability,
    availableFrom: toDateOnlyString(row.availableFrom),
    utilizationRate: row.utilizationRate,
    residencePrefecture: row.residencePrefecture as PrefectureCode | null,
    nearestStation: row.nearestStation,
    freeSkills: readFreeSkills(row.freeSkills),
    unitPriceMin: decimalToNumber(row.unitPriceMin),
    unitPriceMax: decimalToNumber(row.unitPriceMax),
    prefecture: row.prefecture as PrefectureCode | null,
    remoteMode: row.remoteMode as RemoteMode | null,
    employmentType: row.employmentType as EngineerEmploymentType | null,
    // 🔴 ホストの利用者 × 自社所属の人材のときだけ値を返す（取引先の利用者に仕入れ値・商流を見せない）。
    desiredUnitPrice: hostOwned ? row.desiredUnitPrice : null,
    affiliationKind: hostOwned ? (row.affiliationKind as EngineerAffiliationKind) : null,
    affiliationLabel: hostOwned ? row.affiliationLabel : null,
    commercialTier: hostOwned ? row.commercialTier : null,
    officeDaysPerWeek: row.officeDaysPerWeek,
    preferenceNote: row.preferenceNote,
    publicMemo: row.publicMemo,
    internalMemo: row.internalMemo,
    careerSummary: row.careerSummary,
    initials: row.initials,
    gender: row.gender as EngineerGender | null,
    skills,
    careers,
  };
}

/**
 * 台帳のスキル（`engineer_skills`。`skillId` 昇順）。
 * 🔴 T-12-16 で `export` にした。呼び出してよいのは本ファイルの 2 経路と #46b（`lib/proposals/snapshot-diff.ts`。
 *    凍結の形に写して現在値として並べる）だけである。**記録（`recordEngineerView`）を伴わない読み取りに使わない。**
 */
export async function readEngineerSkills(
  db: EngineerDb,
  engineerId: string,
): Promise<readonly EngineerSkillView[]> {
  const rows = await db.engineerSkill.findMany({
    where: { engineerId },
    select: {
      skillId: true,
      yearsOfExperience: true,
      level: true,
      skill: { select: { name: true, category: true } },
    },
    // 🔴 決定的な順序（同じ入力なら同じ並び。docs/05 §4.8）。
    orderBy: [{ skillId: 'asc' }],
  });
  return rows.map((entry) => ({
    skillId: entry.skillId,
    name: entry.skill.name,
    yearsOfExperience: Number(entry.yearsOfExperience.toString()),
    level: entry.level,
    category: entry.skill.category,
  }));
}

/**
 * 🔴 **閲覧を `AuditLog` に記録する唯一の経路**（`BR-27` / `F-008 AC-4`）。
 *
 * 🔴 T-05-06 で `export` にした。呼び出してよいのは「**1 人のエンジニアの経歴・連絡先に
 *    到達する読み取り**」だけであり、現時点では本ファイルの 2 経路と
 *    `lib/skill-sheets/service.ts` の `readSkillSheetVersions`（`S-008`）、および
 *    `lib/proposals/snapshot-diff.ts` の `readProposalSnapshotDiff`（#46b。T-12-16。`via='SNAPSHOT_DIFF'`）である。
 *    **記録を伴わないその種の読み取りを増やさない**ために、新しい呼び出し元を足すときは
 *    `EngineerViewVia` に経路を足すこと（`via` を使い回すと、どの画面から PII に到達したかが
 *    追えなくなる）。
 *
 * 🔴 **線引き（T-05-09 で明示した）**: 記録の対象は `BR-27` / `F-008 AC-4` が定める
 *    「エンジニア**詳細**の閲覧」である。**台帳の一覧（`S-005` / `#15`）は対象外**であり、
 *    `docs/04` §S-005 も記録を**行クリック（→ `S-006`）**に置いている（§16.1 の
 *    `engineer.view` のフック箇所も `#17` である）。一覧の描画ごとに 50 行を記録すると、
 *    「誰の経歴を、誰が、いつ見たか」が台帳を開いた記録で埋まって読めなくなり（`S-041`）、
 *    1 回の検索の書き込みが 50 行増えて `F-009 AC-4`（p95 1 秒）も満たせない。
 *    ⚠️ **この線引きを変えるのは人間の判断事項**である（`CLAUDE.md` §8.6 /
 *    docs/05 §6.4「#15 の実装の決着（T-05-09）」）。
 *
 * 🔴 記録は**業務トランザクションの内側**（`writeAuditLog`）で書く。書けなければトランザクション
 *    ごと巻き戻り、**内容は返らない**（`F-012 AC-2` と同じ規律）。`withApiRoute` の `audit`
 *    オプションを使わない理由は docs/05 §6.4「#17 の実装の決着（T-05-02）」に書いた:
 *    ①画面（サーバコンポーネント）は Route Handler を通らないため、ルート側に置くと
 *    **画面経路だけ記録が漏れる** ②`audit` オプションはハンドラの前に別トランザクションで
 *    書くため、**404（境界外・不存在）でも「閲覧した」記録が残る**。
 */
export async function recordEngineerView(
  db: EngineerDb,
  ctx: AuthenticatedTenantCtx,
  engineerId: string,
  via: EngineerViewVia,
  meta: EngineerViewMeta,
  detail: EngineerViewDetail = {},
): Promise<void> {
  await writeAuditLog(db, {
    action: ENGINEER_AUDIT_ACTIONS.view,
    actorKind: 'USER',
    actorId: ctx.userId,
    targetType: 'Engineer',
    targetId: engineerId,
    // 🔴 PII を載せない（`AuditSummary` の規約）。経路の区別と、#46b では提案の参照だけを残す。
    summary: { via, ...(detail.proposalId === undefined ? {} : { proposalId: detail.proposalId }) },
    ipAddress: meta.ipAddress,
    deviceKind: ctx.deviceKind,
  });
}

/**
 * `GET /api/engineers/{id}`（docs/05 §6.4 #17）と `S-006`（詳細）が読む経路。T-05-02。
 *
 * 🔴 **境界外・不存在はどちらも 404**（docs/05 §4.8 / `F-008 AC-3`）。母集団を絞るのは
 *    `engineers` の RLS（C3 `OWNER_SCOPED`）であり、ここに `where` を足さない。ホスト所属の
 *    利用者からは他パートナー所有の行がそもそも見えないため、**実名・所属会社名に到達できない**
 *    （到達できるのは SP-08 の匿名 5 項目か SP-09 の `EngineerSnapshot` だけ）。
 * 🔴 見えない行の「閲覧」は無いので、404 のときは記録も残さない。
 *
 * ⚠️ `piiPurgedAt`（保持期間の到来で連絡先とスキルシートを削除した行。`F-046` / `docs/04` §S-006 の
 *    「保持期間を過ぎて削除されました」）の分岐は **SP-16 T-16-06 の範囲**であり、削除ジョブが
 *    存在しない Phase 1 では到達しない。ここに先回りの分岐を書かない（動かせない分岐は腐る）。
 */
export async function readEngineerDetail(
  ctx: AuthenticatedTenantCtx,
  id: string,
  meta: EngineerViewMeta,
): Promise<EngineerDetailView> {
  return withTenant(ctx, async (db) => {
    const row = await db.engineer.findFirst({
      where: { id },
      select: { ...ENGINEER_BASE_SELECT, createdAt: true, updatedAt: true },
    });
    if (row === null) throw new NotFoundError();

    await recordEngineerView(db, ctx, row.id, ENGINEER_VIEW_VIA.detail, meta);

    // 🔴 T-09-12: 経歴の閲覧に別 action を作らない —— `BR-27` の「エンジニア詳細の閲覧」の一部である。
    return {
      ...toEngineerBaseView(
        ctx,
        row,
        await readEngineerSkills(db, row.id),
        await readEngineerCareers(db, row.id),
      ),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  });
}

/**
 * `S-007`（編集）が初期値を読む経路。
 *
 * 🔴 **閲覧を `AuditLog` に記録する**（`BR-27` / `F-008 AC-4`）。氏名・連絡先という PII を
 *    画面に出す以上、詳細画面（`S-006` / `#17`）と同じ扱いにする（`summary.via` だけが違う）。
 * 🔴 境界外・不存在はどちらも 404（docs/05 §4.8）。記録も残さない（見えない行の閲覧は無い）。
 */
export async function readEngineerForEdit(
  ctx: AuthenticatedTenantCtx,
  id: string,
  meta: EngineerViewMeta,
): Promise<EngineerEditView> {
  return withTenant(ctx, async (db) => {
    const row = await db.engineer.findFirst({
      where: { id },
      select: {
        ...ENGINEER_BASE_SELECT,
        contactEmail: true,
        contactPhone: true,
        ownerPartnerCompanyId: true,
        ...CAREER_SUMMARY_DRAFT_VIEW_SELECT,
      },
    });
    if (row === null) throw new NotFoundError();

    await recordEngineerView(db, ctx, row.id, ENGINEER_VIEW_VIA.editForm, meta);
    const draftVisible = ctx.partnerCompanyId === null && row.ownerPartnerCompanyId === null;

    return {
      ...toEngineerBaseView(
        ctx,
        row,
        await readEngineerSkills(db, row.id),
        await readEngineerCareers(db, row.id),
      ),
      contactEmail: row.contactEmail,
      contactPhone: row.contactPhone,
      careerSummaryDraft: draftVisible ? toCareerSummaryDraftView(row) : null,
    };
  });
}

// 🔴 T-05-03: グローバル辞書の読み取り（`S-007` のスキル選択）は `lib/skills/service.ts` の
//    `listSkills` に移した。`GET /api/skills`（#23）と画面が**同じ関数**を通るようにするため
//    （2 本あると並び順と絞り込みがずれる）。`F-010 AC-2`「テナントから編集できない」は
//    引き続き DB 権限（`GRANT SELECT` のみ）が担保する。
