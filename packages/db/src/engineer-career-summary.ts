// packages/db/src/engineer-career-summary.ts
// ✅ 2026-12-02（宮田の指示）: 人材の「経歴サマリ」の AI 下書き（`proposal-drafter`）の読み書き。
//
// 🔴 生成の対象は**自社所属の人材だけ**（`owner_partner_company_id IS NULL`）。取引先が持ち込んだ人材の
//    経歴をホストのテナントの AI 枠で要約する根拠（誰が費用を負うか・取引先の同意）が決まっていないため。
//    ジョブ文脈（ホスト相当）の RLS でも取引先の人材は見えないが、述語でも明示する。
// 🔴 AI の書き込みで `engineers.updated_at` を動かさない（一覧の並びと「更新日」は人の操作の記録）。
//    読んだ時点の `updated_at` を条件にした CAS にし、同じ値を書き戻す —— 間に人の保存があれば 0 件になり、
//    人の入力を AI が上書きしない。
// 🔴 下書きの本文・直前の値を監査ログに載せない（載せるのは操作と列名だけ）。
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
import type { AuthenticatedTenantCtx, SystemTenantCtx } from './context.js';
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
  autoApply: 'CAREER_SUMMARY_AUTO_APPLY',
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

/** 既知値に載せる企業名の上限（テナントの案件のエンド企業名・取引先名）。 */
const MASK_COMPANY_NAMES_MAX = 500;

function nonEmpty(values: readonly (string | null | undefined)[]): string[] {
  const unique = new Set<string>();
  for (const value of values) if (typeof value === 'string' && value.trim().length > 0) unique.add(value);
  return [...unique];
}

function unitPriceTerm(value: { toFixed(digits: number): string } | null): string[] {
  return value === null ? [] : [value.toFixed(0)];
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
        initials: true, unitPriceMin: true, unitPriceMax: true, careerSummaryAiInputHash: true,
      },
    });
    if (row === null) return null;
    const state = await readCareerSummaryInputIn(db, engineerId);
    const [projects, partners] = await Promise.all([
      db.project.findMany({
        where: { endClientName: { not: null } },
        select: { endClientName: true },
        distinct: ['endClientName'],
        orderBy: { endClientName: 'asc' },
        take: MASK_COMPANY_NAMES_MAX,
      }),
      db.partnerCompany.findMany({ select: { name: true }, orderBy: { name: 'asc' }, take: MASK_COMPANY_NAMES_MAX }),
    ]);
    return {
      ...state,
      storedHash: row.careerSummaryAiInputHash,
      maskValues: {
        fullNames: nonEmpty([row.displayName, row.initials]),
        birthDates: nonEmpty([row.birthDate === null ? null : row.birthDate.toISOString().slice(0, 10)]),
        emails: nonEmpty([row.contactEmail]),
        phones: nonEmpty([row.contactPhone]),
        affiliations: nonEmpty([row.affiliationLabel]),
        unitPrices: [...unitPriceTerm(row.unitPriceMin), ...unitPriceTerm(row.unitPriceMax)],
        endClientNames: nonEmpty([...projects.map((p) => p.endClientName), ...partners.map((p) => p.name)]),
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

/** ジョブの書き込みの帰結。 */
export type CareerSummaryWriteResult = 'SAVED' | 'NOT_FOUND' | 'STALE' | 'CONFLICT';

export type CareerSummaryJobWrite =
  | { readonly kind: 'DRAFT'; readonly text: string; readonly provenance: CareerSummaryProvenance }
  | { readonly kind: 'AUTO_APPLIED'; readonly text: string; readonly provenance: CareerSummaryProvenance }
  | { readonly kind: 'FAILED'; readonly provenance: CareerSummaryProvenance }
  | { readonly kind: 'SKIPPED_QUOTA' | 'SKIPPED_COST_LIMIT' };

const CAS_ATTEMPTS = 3;

/**
 * 🔴 ジョブの結果を書く唯一の経路。
 *
 * - 書く直前に入力を読み直し、`inputHash` と違えば書かない（`STALE`。新しい保存が別のジョブを積んでいる）。
 * - `DRAFT` … 下書きだけを書く。🔴 `career_summary` に触れない（採用済みの値を上書きしない）。
 * - `AUTO_APPLIED` … `career_summary` を書き、直前の値を `career_summary_ai_previous` に残す。監査ログ（主体 SYSTEM）。
 * - `SKIPPED_*` / `FAILED` … 帰結と入力のハッシュだけを書く（同じ入力で保存のたびに呼び直さない）。
 *   古い入力の下書きは残さない（下書きは常に最新の入力に対応させる）。
 */
export async function writeCareerSummaryJobResult(
  ctx: SystemTenantCtx,
  input: { readonly engineerId: string; readonly inputHash: string; readonly now: Date; readonly result: CareerSummaryJobWrite },
): Promise<CareerSummaryWriteResult> {
  return withTenant(ctx, async (db) => {
    for (let attempt = 0; attempt < CAS_ATTEMPTS; attempt += 1) {
      const row = await db.engineer.findFirst({
        where: { id: input.engineerId, ownerPartnerCompanyId: null },
        select: { updatedAt: true, careerSummary: true },
      });
      if (row === null) return 'NOT_FOUND';
      const current = await readCareerSummaryInputIn(db, input.engineerId);
      if (current.inputHash !== input.inputHash) return 'STALE';

      const result = input.result;
      const outcome: CareerSummaryAiOutcome = result.kind;
      const provenance = 'provenance' in result
        ? {
            careerSummaryAiRole: CAREER_SUMMARY_AI_ROLE,
            careerSummaryAiPromptVersion: result.provenance.promptVersion,
            careerSummaryAiModel: result.provenance.modelId,
          }
        : { careerSummaryAiRole: null, careerSummaryAiPromptVersion: null, careerSummaryAiModel: null };
      const generated = result.kind === 'DRAFT' || result.kind === 'AUTO_APPLIED';
      const data = {
        ...provenance,
        careerSummaryAiInputHash: input.inputHash,
        careerSummaryAiOutcome: outcome,
        careerSummaryAiOutcomeAt: input.now,
        careerSummaryAiGeneratedAt: generated ? input.now : null,
        careerSummaryDraft: result.kind === 'DRAFT' ? result.text : null,
        ...(result.kind === 'AUTO_APPLIED'
          ? { careerSummary: result.text, careerSummaryAiPrevious: row.careerSummary }
          : {}),
        // 🔴 AI の書き込みで更新日を動かさない（読んだ値を書き戻す = CAS の条件と同じ値）。
        updatedAt: row.updatedAt,
      };
      const updated = await db.engineer.updateMany({
        where: { id: input.engineerId, ownerPartnerCompanyId: null, updatedAt: row.updatedAt },
        data,
      });
      if (updated.count !== 1) continue;
      if (result.kind === 'AUTO_APPLIED') {
        await writeAuditLog(db, {
          action: CAREER_SUMMARY_AUDIT_ACTION,
          actorKind: 'SYSTEM',
          actorId: null,
          targetType: 'Engineer',
          targetId: input.engineerId,
          summary: {
            operation: CAREER_SUMMARY_AUDIT_OPERATIONS.autoApply,
            mode: 'AUTO',
            fields: 'careerSummary,careerSummaryAiPrevious',
            jobQueue: ctx.job.queue,
            jobId: ctx.job.jobId,
          },
        });
      }
      return 'SAVED';
    }
    return 'CONFLICT';
  });
}

/** 画面（`S-007`）に出す下書きの状態。🔴 直前の値・入力のハッシュ・モデルは出さない。 */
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
      select: { careerSummaryDraft: true, careerSummaryAiGeneratedAt: true, careerSummaryAiOutcome: true },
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
      summary: adopt
        ? { operation: CAREER_SUMMARY_AUDIT_OPERATIONS.adopt, fields: 'careerSummary,careerSummaryDraft' }
        : { operation: CAREER_SUMMARY_AUDIT_OPERATIONS.discard, fields: 'careerSummaryDraft' },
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
