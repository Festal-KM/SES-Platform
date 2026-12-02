// apps/web/lib/engineers/career-summary.ts
// ✅ 2026-12-02（宮田の指示）: 人材の経歴サマリの AI 下書き（`proposal-drafter`）の web 側。
//
// - 保存（#16 の POST / PATCH）の**同じトランザクションの中で**今の入力のハッシュを読み、コミット後にジョブを積む。
// - 🔴 生成の対象は自社所属の人材だけ（ホストの利用者が保存したとき）。取引先の利用者の保存では積まない。
// - 🔴 AI はここから呼ばない（`apps/worker` のジョブだけが `runRole` を呼ぶ）。
import {
  decideCareerSummaryDraft,
  readCareerSummarySaveStateIn,
  requestCareerSummaryDraft,
  requireHost,
  type AuthenticatedTenantCtx,
  type CareerSummarySaveStateDb,
} from '@ses/db';
import { shouldEnqueueCareerSummaryOnSave } from '@ses/domain';
import { ConflictError, NotFoundError, ValidationError } from '../api/errors';
import {
  optionalEngineerCareerSummaryQueue,
  requireEngineerCareerSummaryQueue,
} from '../jobs/engineer-career-summary-queue';

export type CareerSummaryPlan = { readonly engineerId: string; readonly inputHash: string };

/** 保存のトランザクションの中で呼ぶ。積むべきでなければ `null`。 */
export async function planCareerSummaryOnSave(
  db: CareerSummarySaveStateDb,
  ctx: AuthenticatedTenantCtx,
  engineerId: string,
): Promise<CareerSummaryPlan | null> {
  if (ctx.partnerCompanyId !== null) return null;
  const state = await readCareerSummarySaveStateIn(db, engineerId);
  if (state === null) return null;
  if (!shouldEnqueueCareerSummaryOnSave({ empty: state.empty, currentHash: state.inputHash, storedHash: state.storedHash })) {
    return null;
  }
  return { engineerId, inputHash: state.inputHash };
}

/**
 * 保存のコミット後に積む。🔴 保存はコミット済みなので、積めなくても保存を失敗にしない
 * （下書きが作られないだけ。画面の「AI で下書きを作る」から明示的に作り直せる）。
 */
export async function enqueueCareerSummaryAfterSave(ctx: AuthenticatedTenantCtx, plan: CareerSummaryPlan | null): Promise<void> {
  if (plan === null) return;
  const queue = optionalEngineerCareerSummaryQueue();
  if (queue === null) return;
  try {
    await queue.enqueue({ tenantId: ctx.tenantId, engineerId: plan.engineerId, inputHash: plan.inputHash, trigger: 'SAVE' });
  } catch (error) {
    // 🔴 本文・経歴を載せない（例外の種類だけ）。
    console.error('engineer.career-summary の enqueue に失敗しました', error instanceof Error ? error.name : 'unknown');
  }
}

export type CareerSummaryDraftCommand = {
  readonly operation: 'ADOPT' | 'DISCARD' | 'REQUEST';
  /** 採用・破棄で必須（画面で見ていた下書きの生成日時）。 */
  readonly generatedAt?: string | undefined;
};

export type CareerSummaryDraftCommandResult =
  | { readonly status: 'ADOPTED'; readonly careerSummary: string }
  | { readonly status: 'DISCARDED' }
  | { readonly status: 'REQUESTED' }
  | { readonly status: 'NO_INPUT' };

/** `POST /api/engineers/{id}/career-summary-draft`（採用・破棄・再作成の依頼）。 */
export async function runCareerSummaryDraftCommand(
  ctx: AuthenticatedTenantCtx,
  engineerId: string,
  command: CareerSummaryDraftCommand,
  meta: { readonly ipAddress: string | null; readonly now: Date },
): Promise<CareerSummaryDraftCommandResult> {
  requireHost(ctx);
  if (command.operation === 'REQUEST') {
    const requested = await requestCareerSummaryDraft(ctx, { engineerId, ipAddress: meta.ipAddress });
    if (requested.kind === 'NOT_FOUND') throw new NotFoundError();
    if (requested.kind === 'NO_INPUT') return { status: 'NO_INPUT' };
    const queue = requireEngineerCareerSummaryQueue();
    const job = { tenantId: ctx.tenantId, engineerId, inputHash: requested.inputHash, trigger: 'REQUEST' as const };
    // 🔴 前回のジョブが `failed` で残っていると同じ `jobId` の追加が黙って捨てられる。利用者の明示操作の経路だけが消す。
    if ((await queue.enqueue(job)) === 'BLOCKED_BY_FAILED_JOB') {
      await queue.removeFailedJob(job);
      await queue.enqueue(job);
    }
    return { status: 'REQUESTED' };
  }
  if (command.generatedAt === undefined) throw new ValidationError(['generatedAt']);
  const decided = await decideCareerSummaryDraft(ctx, {
    engineerId,
    operation: command.operation,
    generatedAt: new Date(command.generatedAt),
    now: meta.now,
    ipAddress: meta.ipAddress,
  });
  if (decided.kind === 'NOT_FOUND') throw new NotFoundError();
  if (decided.kind === 'CONFLICT') throw new ConflictError();
  return decided.kind === 'ADOPTED' ? { status: 'ADOPTED', careerSummary: decided.careerSummary } : { status: 'DISCARDED' };
}
