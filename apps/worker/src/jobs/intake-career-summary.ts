// apps/worker/src/jobs/intake-career-summary.ts
// ✅ 2026-12-03（宮田の指示）: `intake.career-summary` — 人材の新規登録画面で、登録前の経歴から経歴サマリを作る。
//
// 🔴 起動と配線だけ。入力は web が `mask()` を通した後の事実（経歴の行とスキル名・年数）だけで、ここでも
//    もう一度 `mask()` を通す（既知値なしのパターン検出。二重の伏せ）。
// 🔴 結果は本人の一時的な実行記録（`intake_ai_runs`。15 分で失効）に書くだけ。台帳には書かない。
// 🔴 月の件数の枠（`AI_UNIT_PROPOSAL_DRAFT`）が尽きている / 日次の原価上限に達しているときは呼ばず、理由を返す。
// 🔴 AI の失敗を握り潰さない（`FAILED` を書いて投げ直す）。ジョブ自体は再試行しない（`attempts: 1`）。
import {
  AiCostLimitExceededError,
  careerSummaryDrafterSpec,
  careerSummaryTextFromOutput,
  createRoleRunner,
  mask,
  type AiRoleRunner,
  type RoleModelResolver,
  type createAiClient,
} from '@ses/ai';
import {
  claimIntakeAiRun,
  finishIntakeAiRun,
  readTenantUsageSnapshot,
  resolveTenantQuotas,
  systemTenantCtx,
  type SystemTenantCtx,
  type TenantQuotaDefaults,
} from '@ses/db';
import { CAREER_SUMMARY_TEXT_MAX } from '@ses/domain';
import { createAiCostGuard } from '../ai/cost-guard.js';
import { createAiUsageRecorder } from '../ai/usage-recorder.js';
import { InvalidJobPayloadError, requireUuid } from './payload.js';

const QUEUE = 'intake.career-summary';
const NO_KNOWN_VALUES = { fullNames: [], birthDates: [], emails: [], phones: [], affiliations: [], unitPrices: [], endClientNames: [] } as const;

/** 実行記録の入力（web の `careerSummaryRunInputSchema` と同じ形）。🔴 それ以外の形は受け取らない。 */
export function careerSummaryRunFacts(input: unknown): string {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) throw new Error('経歴サマリの入力が不正です');
  const value = input as Record<string, unknown>;
  if (Object.keys(value).sort().join(',') !== 'careerSummaryFacts,inputHash,maskHits') throw new Error('経歴サマリの入力が不正です');
  const facts = value.careerSummaryFacts;
  if (typeof facts !== 'string' || facts.length === 0 || facts.length > 60_000) throw new Error('経歴サマリの入力が不正です');
  const parsed: unknown = JSON.parse(facts);
  if (typeof parsed !== 'object' || parsed === null || Object.keys(parsed).sort().join(',') !== 'careers,skills') {
    throw new Error('経歴サマリの入力が不正です');
  }
  return facts;
}

export type IntakeCareerSummaryStore = {
  readQuota(ctx: SystemTenantCtx, now: Date): Promise<{ readonly used: number; readonly quota: number }>;
};

export function createIntakeCareerSummaryHandler(deps: {
  readonly now: () => Date;
  readonly store: IntakeCareerSummaryStore;
  readonly runnerFor: (job: { readonly queue: string; readonly jobId: string }) => AiRoleRunner;
  /** テストで差し替える（既定は `@ses/db`）。 */
  readonly runs?: { readonly claim: typeof claimIntakeAiRun; readonly finish: typeof finishIntakeAiRun };
}) {
  const runs = deps.runs ?? { claim: claimIntakeAiRun, finish: finishIntakeAiRun };
  return async (raw: unknown, jobId: string): Promise<'COMPLETED' | 'SKIPPED_QUOTA' | 'SKIPPED_COST_LIMIT' | 'NOT_FOUND'> => {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new InvalidJobPayloadError(QUEUE, 'オブジェクトではありません');
    const payload = raw as Record<string, unknown>;
    if (Object.keys(payload).some((key) => key !== 'tenantId' && key !== 'runId')) throw new InvalidJobPayloadError(QUEUE, '未定義の項目があります');
    const tenantId = requireUuid(QUEUE, 'tenantId', payload.tenantId);
    const runId = requireUuid(QUEUE, 'runId', payload.runId);
    const job = { queue: QUEUE, jobId };
    const ctx = systemTenantCtx(tenantId, job);
    const run = await runs.claim(ctx, runId, deps.now());
    if (!run) return 'NOT_FOUND';
    try {
      const facts = careerSummaryRunFacts(run.input);
      const quota = await deps.store.readQuota(ctx, deps.now());
      if (quota.used >= quota.quota) {
        await runs.finish(ctx, { id: runId, now: deps.now(), output: { skipped: 'QUOTA' } });
        return 'SKIPPED_QUOTA';
      }
      const masked = mask(facts, NO_KNOWN_VALUES);
      let result;
      try {
        result = await deps.runnerFor(job).runRole(
          careerSummaryDrafterSpec,
          { facts: masked.text },
          { tenantId, targetType: 'INTAKE', targetId: runId, maskHits: masked.hits, now: deps.now },
        );
      } catch (error) {
        if (error instanceof AiCostLimitExceededError) {
          await runs.finish(ctx, { id: runId, now: deps.now(), output: { skipped: 'COST_LIMIT' } });
          return 'SKIPPED_COST_LIMIT';
        }
        throw error;
      }
      const text = result.ok ? careerSummaryTextFromOutput(result.output) : '';
      if (!result.ok || text.length === 0 || text.length > CAREER_SUMMARY_TEXT_MAX) throw new Error('経歴サマリの生成に失敗しました');
      // 🔴 出所（ロール・プロンプト版・モデル・生成日時）を生成物と一緒に残す（§12.3）。登録時に人材の列へ引き継ぐ。
      await runs.finish(ctx, {
        id: runId,
        now: deps.now(),
        output: {
          summary: text,
          role: careerSummaryDrafterSpec.role,
          promptVersion: result.provenance.promptVersion,
          modelId: result.provenance.modelId,
          generatedAt: deps.now().toISOString(),
        },
      });
      return 'COMPLETED';
    } catch (error) {
      await runs.finish(ctx, { id: runId, now: deps.now() });
      throw error;
    }
  };
}

/** 本番の配線（`runtime.ts`）。 */
export function createIntakeCareerSummaryJob(deps: {
  readonly aiClient: ReturnType<typeof createAiClient>;
  readonly models: RoleModelResolver;
  readonly aiDailyCostLimitUsd: string;
  readonly quotaDefaults: TenantQuotaDefaults;
  readonly now: () => Date;
}) {
  return createIntakeCareerSummaryHandler({
    now: deps.now,
    store: {
      async readQuota(ctx, now) {
        const [quotas, usage] = await Promise.all([
          resolveTenantQuotas(ctx, { now, defaults: deps.quotaDefaults }),
          readTenantUsageSnapshot(ctx, now),
        ]);
        return { used: usage.aiUnits.AI_UNIT_PROPOSAL_DRAFT, quota: quotas.aiUnitQuotas.AI_UNIT_PROPOSAL_DRAFT };
      },
    },
    runnerFor: (job) => createRoleRunner({
      client: deps.aiClient,
      usage: createAiUsageRecorder(job),
      costGuard: createAiCostGuard({ job, dailyLimitUsd: deps.aiDailyCostLimitUsd }),
      models: deps.models,
    }),
  });
}
