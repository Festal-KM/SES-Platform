// packages/db/src/engineer-career-summary.ts
// ✅ 2026-12-02（宮田の指示）: 人材の「経歴サマリ」の AI 下書き（`proposal-drafter`）の読み書き。
//
// 🔴 生成の対象は**自社所属の人材だけ**（`owner_partner_company_id IS NULL`）。取引先が持ち込んだ人材の
//    経歴をホストのテナントの AI 枠で要約する根拠（誰が費用を負うか・取引先の同意）が決まっていないため。
//    ジョブ文脈（ホスト相当）の RLS でも取引先の人材は見えないが、述語でも明示する。
// 🔴 AI の書き込みで `engineers.updated_at` を動かさない（一覧の並びと「更新日」は人の操作の記録）。
//    読んだ時点の `updated_at` を条件にした CAS にし、同じ値を書き戻す —— 間に人の保存があれば 0 件になり、
//    人の入力を AI が上書きしない。
// 🔴 下書きの本文を監査ログに載せない（載せるのは操作・列名・出所だけ）。
import { createHash } from 'node:crypto';
import {
  buildCareerSummaryInput,
  careerSummaryHashSource,
  isCareerSummaryInputEmpty,
  type CareerSummaryAiOutcome,
  type CareerSummaryInput,
  type RoleApprovalModeValue,
} from '@ses/domain';
import { writeAuditLog } from './audit.js';
import { requireHost, type AuthenticatedTenantCtx, type SystemTenantCtx } from './context.js';
import { withTenant } from './with-tenant.js';

type Db = Parameters<Parameters<typeof withTenant<void>>[1]>[0];
type InputDb = Pick<Db, 'engineerCareer' | 'engineerSkill'>;

export const CAREER_SUMMARY_AI_ROLE = 'proposal-drafter' as const;
/** 監査ログの action（独自 action を作らない。`S-041` の接尾辞族 `*.update` に乗せる）。 */
export const CAREER_SUMMARY_AUDIT_ACTION = 'engineer.update';
/** 監査ログの `summary.operation`（値は列挙値。本文を載せない）。 */
export const CAREER_SUMMARY_AUDIT_OPERATIONS = {
  adopt: 'CAREER_SUMMARY_DRAFT_ADOPT',
  discard: 'CAREER_SUMMARY_DRAFT_DISCARD',
  request: 'CAREER_SUMMARY_DRAFT_REQUEST',
} as const;

/** 入力のハッシュ（sha256 / 16 進 64 桁。`engineers_career_summary_ai_input_hash_check`）。 */
export function careerSummaryInputHash(input: CareerSummaryInput): string {
  return createHash('sha256').update(careerSummaryHashSource(input), 'utf8').digest('hex');
}

/** 台帳の経歴とスキルから AI の入力を組み立てる（同じトランザクションの中で呼ぶ）。 */
export async function readCareerSummaryInputIn(
  db: InputDb,
  engineerId: string,
): Promise<{ readonly input: CareerSummaryInput; readonly inputHash: string; readonly empty: boolean }> {
  const [careers, skills] = await Promise.all([
    db.engineerCareer.findMany({
      where: { engineerId },
      select: { periodFrom: true, periodTo: true, role: true, description: true, technologies: true },
    }),
    db.engineerSkill.findMany({
      where: { engineerId },
      select: { yearsOfExperience: true, skill: { select: { name: true } } },
    }),
  ]);
  const input = buildCareerSummaryInput({
    careers,
    skills: skills.map((row) => ({ name: row.skill.name, yearsOfExperience: Number(row.yearsOfExperience.toString()) })),
  });
  return { input, inputHash: careerSummaryInputHash(input), empty: isCareerSummaryInputEmpty(input) };
}

/**
 * 保存の直後に読む「今の入力」と「前回生成した入力」（web の保存経路。同じトランザクションの中で呼ぶ）。
 * 🔴 取引先の人材は `null`（生成の対象外）。
 */
export type CareerSummarySaveStateDb = Pick<Db, 'engineer' | 'engineerCareer' | 'engineerSkill'>;

export async function readCareerSummarySaveStateIn(
  db: CareerSummarySaveStateDb,
  engineerId: string,
): Promise<{ readonly inputHash: string; readonly empty: boolean; readonly storedHash: string | null } | null> {
  const row = await db.engineer.findFirst({
    where: { id: engineerId, ownerPartnerCompanyId: null },
    select: { careerSummaryAiInputHash: true },
  });
  if (row === null) return null;
  const state = await readCareerSummaryInputIn(db, engineerId);
  return { inputHash: state.inputHash, empty: state.empty, storedHash: row.careerSummaryAiInputHash };
}

/** マスキングの既知値（`@ses/ai` の `KnownSensitiveValues` と同じ形。🔴 AI には送らず、伏せるためだけに使う）。 */
export type CareerSummaryMaskValues = {
  readonly fullNames: readonly string[];
  readonly birthDates: readonly string[];
  readonly emails: readonly string[];
  readonly phones: readonly string[];
  readonly affiliations: readonly string[];
  readonly unitPrices: readonly string[];
  readonly endClientNames: readonly string[];
};

export type CareerSummaryJobState = {
  readonly input: CareerSummaryInput;
  readonly inputHash: string;
  readonly empty: boolean;
  readonly storedHash: string | null;
  readonly maskValues: CareerSummaryMaskValues;
};

function nonEmpty(values: readonly (string | null | undefined)[]): string[] {
  const unique = new Set<string>();
  for (const value of values) if (typeof value === 'string' && value.trim().length > 0) unique.add(value);
  return [...unique];
}

function unitPriceTerm(value: { toFixed(digits: number): string } | null): string[] {
  return value === null ? [] : [value.toFixed(0)];
}

/**
 * ✅ 2026-12-03: 新規登録画面の「AIで生成」（`intake.career-summary`）で作った文を、登録した人材に結び付ける。
 * 同じトランザクションの中で、`planCareerSummaryOnSave` の前に呼ぶ。
 *
 * - 記録は**本人のもの・完了済み・失効前**だけ（他人の記録 ID を渡されても何もしない）。
 * - 入力のハッシュ（台帳と同じ規則）を `career_summary_ai_input_hash` に入れる —— 入力が生成時のままなら、
 *   保存の契機の自動生成が同じ入力でもう一度 AI を呼ばない（件数を 2 度使わない）。
 * - 経歴サマリが生成した文のままなら、出所（ロール・版・モデル・生成日時）と帰結 `ADOPTED` を残す（§12.3）。
 *   利用者が直した文は人の文として扱い、出所は残さない。
 */
export async function linkIntakeCareerSummaryIn(
  db: Pick<Db, 'intakeAiRun' | 'engineer'>,
  input: { readonly engineerId: string; readonly requestedBy: string; readonly runId: string; readonly careerSummary: string; readonly now: Date },
): Promise<'ADOPTED' | 'HASH_ONLY' | 'IGNORED'> {
  const run = await db.intakeAiRun.findFirst({
    where: { id: input.runId, requestedBy: input.requestedBy, status: 'COMPLETED', expiresAt: { gt: input.now } },
    select: { input: true, output: true },
  });
  const runInput = run?.input as { inputHash?: unknown } | null | undefined;
  const output = run?.output as { summary?: unknown; role?: unknown; promptVersion?: unknown; modelId?: unknown; generatedAt?: unknown } | null | undefined;
  const inputHash = typeof runInput?.inputHash === 'string' && /^[0-9a-f]{64}$/.test(runInput.inputHash) ? runInput.inputHash : null;
  if (inputHash === null || output === null || output === undefined || typeof output.summary !== 'string') return 'IGNORED';
  const generatedAt = typeof output.generatedAt === 'string' ? new Date(output.generatedAt) : null;
  const provenance = output.role === CAREER_SUMMARY_AI_ROLE && typeof output.promptVersion === 'string' && output.promptVersion !== ''
    && typeof output.modelId === 'string' && output.modelId !== '' && generatedAt !== null && !Number.isNaN(generatedAt.getTime())
    ? { promptVersion: output.promptVersion, modelId: output.modelId, generatedAt }
    : null;
  const adopted = provenance !== null && output.summary.trim() === input.careerSummary.trim();
  await db.engineer.updateMany({
    where: { id: input.engineerId, ownerPartnerCompanyId: null },
    data: adopted
      ? {
        careerSummaryAiRole: CAREER_SUMMARY_AI_ROLE,
        careerSummaryAiPromptVersion: provenance.promptVersion,
        careerSummaryAiModel: provenance.modelId,
        careerSummaryAiGeneratedAt: provenance.generatedAt,
        careerSummaryAiInputHash: inputHash,
        careerSummaryAiOutcome: 'ADOPTED',
        careerSummaryAiOutcomeAt: input.now,
      }
      : { careerSummaryAiInputHash: inputHash },
  });
  return adopted ? 'ADOPTED' : 'HASH_ONLY';
}

/** テナントの案件のエンド企業名（distinct）と取引先名。🔴 件数の上限を置かない（伏せ漏れを作らない）。 */
async function readCommerceNamesIn(db: Pick<Db, 'project' | 'partnerCompany'>): Promise<string[]> {
  const [projects, partners] = await Promise.all([
    db.project.findMany({ where: { endClientName: { not: null } }, select: { endClientName: true }, distinct: ['endClientName'] }),
    db.partnerCompany.findMany({ select: { name: true } }),
  ]);
  return nonEmpty([...projects.map((p) => p.endClientName), ...partners.map((p) => p.name)]);
}

/**
 * ✅ 2026-12-03（宮田の指示「登録画面で経歴からサマリを AI で生成」）: 登録前の入力を伏せるための企業名。
 * 🔴 ホストの利用者だけ（取引先の利用者は他社名・エンド企業名を読めないので呼ばせない）。
 */
export async function readCareerSummaryCommerceNames(ctx: AuthenticatedTenantCtx): Promise<readonly string[]> {
  requireHost(ctx);
  return withTenant(ctx, (db) => readCommerceNamesIn(db));
}

/**
 * ジョブが読む状態。🔴 自社所属の人材だけ（見えない・取引先の人材は `null`）。
 * 氏名・生年月日・連絡先・所属・イニシャル・単価・企業名は**マスキングの既知値としてだけ**読む。
 */
export async function readCareerSummaryJobState(
  ctx: SystemTenantCtx,
  engineerId: string,
): Promise<CareerSummaryJobState | null> {
  return withTenant(ctx, async (db) => {
    const row = await db.engineer.findFirst({
      where: { id: engineerId, ownerPartnerCompanyId: null },
      select: {
        displayName: true, birthDate: true, contactEmail: true, contactPhone: true, affiliationLabel: true,
        initials: true, unitPriceMin: true, unitPriceMax: true, desiredUnitPrice: true, careerSummaryAiInputHash: true,
      },
    });
    if (row === null) return null;
    const state = await readCareerSummaryInputIn(db, engineerId);
    // 🔴 件数の上限を置かない（2026-12-02 レビュー指摘）。上限を置くと、それを超えたテナントでは超えた分の企業名が
    //    伏せられないまま LLM に届く（`CLAUDE.md` §3.2）。量はテナントの案件のエンド企業名（distinct）と取引先の数で
    //    決まり、1 回の生成で 1 度だけ読む。
    const endClientNames = await readCommerceNamesIn(db);
    return {
      ...state,
      storedHash: row.careerSummaryAiInputHash,
      maskValues: {
        fullNames: nonEmpty([row.displayName, row.initials]),
        birthDates: nonEmpty([row.birthDate === null ? null : row.birthDate.toISOString().slice(0, 10)]),
        emails: nonEmpty([row.contactEmail]),
        phones: nonEmpty([row.contactPhone]),
        affiliations: nonEmpty([row.affiliationLabel]),
        // ✅ 2026-12-04（レビュー指摘）: 本人希望単価（仕入れ値）も伏せる（登録画面の「AIで生成」と同じ。§3.2）。
        unitPrices: [
          ...unitPriceTerm(row.unitPriceMin),
          ...unitPriceTerm(row.unitPriceMax),
          ...(row.desiredUnitPrice === null ? [] : [String(row.desiredUnitPrice)]),
        ],
        endClientNames,
      },
    };
  });
}

/** `TenantRoleApprovalMode`（行が無ければ `null` = 既定の都度承認）。 */
export async function readCareerSummaryApprovalMode(ctx: SystemTenantCtx): Promise<RoleApprovalModeValue | null> {
  return withTenant(ctx, async (db) => {
    const row = await db.tenantRoleApprovalMode.findFirst({ where: { role: CAREER_SUMMARY_AI_ROLE }, select: { mode: true } });
    if (row === null) return null;
    return row.mode === 'AUTO' ? 'AUTO' : 'PER_ITEM';
  });
}

export type CareerSummaryProvenance = {
  readonly promptVersion: string;
  readonly modelId: string;
};

/**
 * ジョブの書き込みの帰結。`KEPT_DRAFT` = 同じ入力の未決の下書きがあるので、失敗・見送りを書かずに残した。
 */
export type CareerSummaryWriteResult = 'SAVED' | 'KEPT_DRAFT' | 'NOT_FOUND' | 'STALE' | 'CONFLICT';

/**
 * 🔴 生成物の書き込みは `DRAFT` だけ（2026-12-02 レビューの決定 A）。`career_summary` を AI が直接書く経路
 *    （自動承認の適用）は、巻き戻す画面ができるまで**作らない**（`CLAUDE.md` §12.4「後から遡って確認・巻き戻し」）。
 */
export type CareerSummaryJobWrite =
  | { readonly kind: 'DRAFT'; readonly text: string; readonly provenance: CareerSummaryProvenance }
  | { readonly kind: 'FAILED' | 'SKIPPED_QUOTA' | 'SKIPPED_COST_LIMIT' };

const CAS_ATTEMPTS = 3;

/**
 * 🔴 ジョブの結果を書く唯一の経路。
 *
 * - 書く直前に入力を読み直し、`inputHash` と違えば書かない（`STALE`。新しい保存が別のジョブを積んでいる）。
 * - `DRAFT` … 下書きと出所（ロール・プロンプト版・モデル・生成日時）を書く。🔴 `career_summary` に触れない。
 * - `SKIPPED_*` / `FAILED` … 帰結・帰結の日時・入力のハッシュだけを書く（同じ入力で保存のたびに呼び直さない）。
 *   🔴 出所の列（ロール・版・モデル・生成日時）は書き換えない —— それは最後に生成した成果物の記録である（§12.3）。
 *   🔴 **同じ入力の未決の下書きがあれば何も書かない**（`KEPT_DRAFT`）。再作成の依頼が失敗しても、有効な下書きと
 *   その出所を消さない。入力が変わった後の古い下書きは消す（下書きは常に今の入力に対応させる）。
 */
export async function writeCareerSummaryJobResult(
  ctx: SystemTenantCtx,
  input: { readonly engineerId: string; readonly inputHash: string; readonly now: Date; readonly result: CareerSummaryJobWrite },
): Promise<CareerSummaryWriteResult> {
  return withTenant(ctx, async (db) => {
    for (let attempt = 0; attempt < CAS_ATTEMPTS; attempt += 1) {
      const row = await db.engineer.findFirst({
        where: { id: input.engineerId, ownerPartnerCompanyId: null },
        select: { updatedAt: true, careerSummaryDraft: true, careerSummaryAiOutcome: true, careerSummaryAiInputHash: true },
      });
      if (row === null) return 'NOT_FOUND';
      const current = await readCareerSummaryInputIn(db, input.engineerId);
      if (current.inputHash !== input.inputHash) return 'STALE';

      const result = input.result;
      const pendingSameInput = row.careerSummaryDraft !== null
        && row.careerSummaryAiOutcome === 'DRAFT'
        && row.careerSummaryAiInputHash === input.inputHash;
      if (result.kind !== 'DRAFT' && pendingSameInput) return 'KEPT_DRAFT';

      const outcome: CareerSummaryAiOutcome = result.kind;
      const generated = result.kind === 'DRAFT'
        ? {
            careerSummaryDraft: result.text,
            careerSummaryAiRole: CAREER_SUMMARY_AI_ROLE,
            careerSummaryAiPromptVersion: result.provenance.promptVersion,
            careerSummaryAiModel: result.provenance.modelId,
            careerSummaryAiGeneratedAt: input.now,
          }
        : { careerSummaryDraft: null };
      const data = {
        ...generated,
        careerSummaryAiInputHash: input.inputHash,
        careerSummaryAiOutcome: outcome,
        careerSummaryAiOutcomeAt: input.now,
        // 🔴 AI の書き込みで更新日を動かさない（読んだ値を書き戻す = CAS の条件と同じ値）。
        updatedAt: row.updatedAt,
      };
      const updated = await db.engineer.updateMany({
        where: { id: input.engineerId, ownerPartnerCompanyId: null, updatedAt: row.updatedAt },
        data,
      });
      if (updated.count !== 1) continue;
      return 'SAVED';
    }
    return 'CONFLICT';
  });
}

/** 画面（`S-007`）に出す下書きの状態。🔴 入力のハッシュ・モデルは出さない。 */
export type CareerSummaryDraftView = {
  readonly draft: string | null;
  readonly generatedAt: string | null;
  readonly outcome: CareerSummaryAiOutcome | null;
  readonly outcomeAt: string | null;
};

export const CAREER_SUMMARY_DRAFT_VIEW_SELECT = {
  careerSummaryDraft: true,
  careerSummaryAiGeneratedAt: true,
  careerSummaryAiOutcome: true,
  careerSummaryAiOutcomeAt: true,
} as const;

export function toCareerSummaryDraftView(row: {
  readonly careerSummaryDraft: string | null;
  readonly careerSummaryAiGeneratedAt: Date | null;
  readonly careerSummaryAiOutcome: string | null;
  readonly careerSummaryAiOutcomeAt: Date | null;
}): CareerSummaryDraftView {
  return {
    draft: row.careerSummaryDraft,
    generatedAt: row.careerSummaryAiGeneratedAt?.toISOString() ?? null,
    outcome: row.careerSummaryAiOutcome as CareerSummaryAiOutcome | null,
    outcomeAt: row.careerSummaryAiOutcomeAt?.toISOString() ?? null,
  };
}

export type CareerSummaryDraftDecision =
  | { readonly kind: 'ADOPTED'; readonly careerSummary: string }
  | { readonly kind: 'DISCARDED' }
  | { readonly kind: 'NOT_FOUND' }
  /** 画面で見ていた下書きと今の下書きが違う（再生成された / 既に採用・破棄された）。 */
  | { readonly kind: 'CONFLICT' };

/**
 * 🔴 下書きの採用・破棄（利用者の操作。`S-007`）。**見ていた下書き（生成日時）と一致するときだけ**行う。
 *
 * - 採用 … 下書きを `career_summary` に写し、下書きを消す。
 * - 破棄 … 下書きを消す（`career_summary` は変えない）。
 * 監査ログには操作と列名だけを残す（本文を載せない）。
 */
export async function decideCareerSummaryDraft(
  ctx: AuthenticatedTenantCtx,
  input: {
    readonly engineerId: string;
    readonly operation: 'ADOPT' | 'DISCARD';
    readonly generatedAt: Date;
    readonly now: Date;
    readonly ipAddress: string | null;
  },
): Promise<CareerSummaryDraftDecision> {
  return withTenant(ctx, async (db) => {
    const row = await db.engineer.findFirst({
      where: { id: input.engineerId, ownerPartnerCompanyId: null },
      select: {
        careerSummaryDraft: true, careerSummaryAiGeneratedAt: true, careerSummaryAiOutcome: true,
        careerSummaryAiPromptVersion: true, careerSummaryAiModel: true,
      },
    });
    if (row === null) return { kind: 'NOT_FOUND' };
    if (
      row.careerSummaryDraft === null
      || row.careerSummaryAiOutcome !== 'DRAFT'
      || row.careerSummaryAiGeneratedAt?.getTime() !== input.generatedAt.getTime()
    ) {
      return { kind: 'CONFLICT' };
    }
    const draft = row.careerSummaryDraft;
    const adopt = input.operation === 'ADOPT';
    const updated = await db.engineer.updateMany({
      where: {
        id: input.engineerId,
        ownerPartnerCompanyId: null,
        careerSummaryAiOutcome: 'DRAFT',
        careerSummaryAiGeneratedAt: input.generatedAt,
        careerSummaryDraft: draft,
      },
      data: {
        ...(adopt ? { careerSummary: draft } : {}),
        careerSummaryDraft: null,
        careerSummaryAiOutcome: adopt ? 'ADOPTED' : 'DISCARDED',
        careerSummaryAiOutcomeAt: input.now,
      },
    });
    if (updated.count !== 1) return { kind: 'CONFLICT' };
    await writeAuditLog(db, {
      action: CAREER_SUMMARY_AUDIT_ACTION,
      actorKind: 'USER',
      actorId: ctx.userId,
      targetType: 'Engineer',
      targetId: input.engineerId,
      // 🔴 AI の生成物を扱う操作なので出所（プロンプト版・モデル・生成日時）を添える（§12.3）。本文は載せない。
      summary: {
        ...(adopt
          ? { operation: CAREER_SUMMARY_AUDIT_OPERATIONS.adopt, fields: 'careerSummary,careerSummaryDraft' }
          : { operation: CAREER_SUMMARY_AUDIT_OPERATIONS.discard, fields: 'careerSummaryDraft' }),
        role: CAREER_SUMMARY_AI_ROLE,
        promptVersion: row.careerSummaryAiPromptVersion,
        modelId: row.careerSummaryAiModel,
        generatedAt: input.generatedAt.toISOString(),
      },
      ipAddress: input.ipAddress,
      deviceKind: ctx.deviceKind,
    });
    return adopt ? { kind: 'ADOPTED', careerSummary: draft } : { kind: 'DISCARDED' };
  });
}

/**
 * 利用者の明示的な再作成の依頼（`S-007`）。今の入力を読み、ジョブに渡すハッシュを返す。監査ログを残す。
 * 🔴 取引先の人材・見えない人材は `NOT_FOUND`。材料が無ければ `NO_INPUT`（AI を呼ばない）。
 */
export async function requestCareerSummaryDraft(
  ctx: AuthenticatedTenantCtx,
  input: { readonly engineerId: string; readonly ipAddress: string | null },
): Promise<{ readonly kind: 'REQUESTED'; readonly inputHash: string } | { readonly kind: 'NOT_FOUND' } | { readonly kind: 'NO_INPUT' }> {
  return withTenant(ctx, async (db) => {
    const state = await readCareerSummarySaveStateIn(db, input.engineerId);
    if (state === null) return { kind: 'NOT_FOUND' };
    if (state.empty) return { kind: 'NO_INPUT' };
    await writeAuditLog(db, {
      action: CAREER_SUMMARY_AUDIT_ACTION,
      actorKind: 'USER',
      actorId: ctx.userId,
      targetType: 'Engineer',
      targetId: input.engineerId,
      summary: { operation: CAREER_SUMMARY_AUDIT_OPERATIONS.request, fields: 'careerSummaryDraft' },
      ipAddress: input.ipAddress,
      deviceKind: ctx.deviceKind,
    });
    return { kind: 'REQUESTED', inputHash: state.inputHash };
  });
}
