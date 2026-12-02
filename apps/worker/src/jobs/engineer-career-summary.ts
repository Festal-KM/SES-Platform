// apps/worker/src/jobs/engineer-career-summary.ts
// ✅ 2026-12-02（宮田の指示）: `engineer.career-summary` — 人材の経歴サマリの AI 下書き（`proposal-drafter`）。
//
// 🔴 起動と配線だけ。判定は `@ses/domain`（`decideCareerSummaryRun` / `careerSummaryWriteKind`）、
//    読み書きは `@ses/db`（`engineer-career-summary.ts`）、AI 呼び出しは `@ses/ai` の `runRole` だけ。
// 🔴 LLM に渡すのは経歴の行（期間・役割・業務内容・技術）とスキル名・年数だけ。それも `mask()` を通す
//    （氏名・イニシャル・連絡先・所属・単価・企業名を既知値として伏せる）。
// 🔴 冪等: ジョブ ID = 人材 × 入力のハッシュ。実行時にも入力を読み直し、enqueue 時と違えば何もしない（`STALE`）。
//    保存の契機（`SAVE`）では前回生成と同じ入力なら呼ばない（`UNCHANGED`）。
// 🔴 月の件数の枠が尽きている / 日次の原価上限に達しているときは AI を呼ばず、理由を記録して終える（画面は壊さない）。
// 🔴 書くのは常に下書き（2026-12-02 レビューの決定 A）。承認モードが `AUTO` でも `career_summary` を直接書かない
//    （巻き戻す画面ができるまで。`careerSummaryWriteKind`）。
// 🔴 AI の失敗（スキーマ違反・API エラー）を握り潰さない: `FAILED` を記録して終える。ジョブ自体は再試行しない
//    （`runRole` の内部の再試行で完結する。外部への送信ではないので応答不明の隔離は要らない）。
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
  readCareerSummaryApprovalMode,
  readCareerSummaryJobState,
  readTenantUsageSnapshot,
  resolveTenantQuotas,
  systemTenantCtx,
  writeCareerSummaryJobResult,
  type CareerSummaryJobState,
  type CareerSummaryJobWrite,
  type CareerSummaryWriteResult,
  type SystemTenantCtx,
  type TenantQuotaDefaults,
} from '@ses/db';
import {
  CAREER_SUMMARY_TEXT_MAX,
  careerSummaryFactsJson,
  careerSummaryWriteKind,
  decideCareerSummaryRun,
} from '@ses/domain';
import { createAiCostGuard } from '../ai/cost-guard.js';
import { createAiUsageRecorder } from '../ai/usage-recorder.js';
import { InvalidJobPayloadError, requireUuid } from './payload.js';

const QUEUE = 'engineer.career-summary';
const INPUT_HASH = /^[0-9a-f]{64}$/;

export type EngineerCareerSummaryPayload = {
  readonly tenantId: string;
  readonly engineerId: string;
  readonly inputHash: string;
  readonly trigger: 'SAVE' | 'REQUEST';
};

export function parseEngineerCareerSummaryPayload(raw: unknown): EngineerCareerSummaryPayload {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new InvalidJobPayloadError(QUEUE, 'オブジェクトではありません');
  const payload = raw as Record<string, unknown>;
  const allowed = new Set(['tenantId', 'engineerId', 'inputHash', 'trigger']);
  if (Object.keys(payload).some((key) => !allowed.has(key))) throw new InvalidJobPayloadError(QUEUE, '未定義の項目があります');
  const tenantId = requireUuid(QUEUE, 'tenantId', payload.tenantId);
  const engineerId = requireUuid(QUEUE, 'engineerId', payload.engineerId);
  if (typeof payload.inputHash !== 'string' || !INPUT_HASH.test(payload.inputHash)) throw new InvalidJobPayloadError(QUEUE, 'inputHash が不正です');
  if (payload.trigger !== 'SAVE' && payload.trigger !== 'REQUEST') throw new InvalidJobPayloadError(QUEUE, 'trigger が不正です');
  return { tenantId, engineerId, inputHash: payload.inputHash, trigger: payload.trigger };
}

/** DB の読み書き（テストで差し替える）。 */
export type EngineerCareerSummaryStore = {
  readState(ctx: SystemTenantCtx, engineerId: string): Promise<CareerSummaryJobState | null>;
  /** 当月の `AI_UNIT_PROPOSAL_DRAFT` の使用数と上限。 */
  readQuota(ctx: SystemTenantCtx, now: Date): Promise<{ readonly used: number; readonly quota: number }>;
  readApprovalMode(ctx: SystemTenantCtx): Promise<'PER_ITEM' | 'AUTO' | null>;
  write(
    ctx: SystemTenantCtx,
    input: { readonly engineerId: string; readonly inputHash: string; readonly now: Date; readonly result: CareerSummaryJobWrite },
  ): Promise<CareerSummaryWriteResult>;
};

export function createEngineerCareerSummaryStore(quotaDefaults: TenantQuotaDefaults): EngineerCareerSummaryStore {
  return {
    readState: readCareerSummaryJobState,
    async readQuota(ctx, now) {
      const [quotas, usage] = await Promise.all([
        resolveTenantQuotas(ctx, { now, defaults: quotaDefaults }),
        readTenantUsageSnapshot(ctx, now),
      ]);
      return { used: usage.aiUnits.AI_UNIT_PROPOSAL_DRAFT, quota: quotas.aiUnitQuotas.AI_UNIT_PROPOSAL_DRAFT };
    },
    readApprovalMode: readCareerSummaryApprovalMode,
    write: writeCareerSummaryJobResult,
  };
}

export type EngineerCareerSummaryOutcome =
  | 'NOT_FOUND'
  | 'SKIPPED_NO_INPUT'
  | 'SKIPPED_STALE'
  | 'SKIPPED_UNCHANGED'
  | 'SKIPPED_QUOTA'
  | 'SKIPPED_COST_LIMIT'
  | 'FAILED'
  | 'DRAFT'
  /** 同じ入力の未決の下書きがあるので、失敗・見送りを書かずに残した。 */
  | 'KEPT_DRAFT';

export function createEngineerCareerSummaryHandler(deps: {
  readonly now: () => Date;
  readonly store: EngineerCareerSummaryStore;
  /** ジョブごとの `runRole`（利用量の記録・原価上限は既定で `apps/worker/src/ai` の実装）。 */
  readonly runnerFor: (job: { readonly queue: string; readonly jobId: string }) => AiRoleRunner;
}) {
  return async (raw: unknown, jobId: string): Promise<EngineerCareerSummaryOutcome> => {
    const payload = parseEngineerCareerSummaryPayload(raw);
    const job = { queue: QUEUE, jobId };
    const ctx = systemTenantCtx(payload.tenantId, job);
    const state = await deps.store.readState(ctx, payload.engineerId);
    if (state === null) return 'NOT_FOUND';

    const decision = decideCareerSummaryRun({
      trigger: payload.trigger,
      empty: state.empty,
      requestedHash: payload.inputHash,
      currentHash: state.inputHash,
      storedHash: state.storedHash,
    });
    if (decision.kind === 'SKIP') return `SKIPPED_${decision.reason}`;

    // 失敗・見送りの記録。同じ入力の未決の下書きがあれば書かずに残す（`KEPT_DRAFT`。出所ごと保つ。§12.3）。
    const record = async (
      result: Extract<CareerSummaryJobWrite, { kind: 'FAILED' | 'SKIPPED_QUOTA' | 'SKIPPED_COST_LIMIT' }>,
    ): Promise<EngineerCareerSummaryOutcome> => {
      const saved = await deps.store.write(ctx, { engineerId: payload.engineerId, inputHash: state.inputHash, now: deps.now(), result });
      return saved === 'KEPT_DRAFT' ? 'KEPT_DRAFT' : result.kind;
    };

    // 🔴 月の件数の枠（`AI_UNIT_PROPOSAL_DRAFT`）が尽きていたら呼ばない（利用者の意図しない自動生成で超過させない）。
    const quota = await deps.store.readQuota(ctx, deps.now());
    if (quota.used >= quota.quota) {
      return record({ kind: 'SKIPPED_QUOTA' });
    }

    const masked = mask(careerSummaryFactsJson(state.input), state.maskValues);
    let result;
    try {
      result = await deps.runnerFor(job).runRole(
        careerSummaryDrafterSpec,
        { facts: masked.text },
        { tenantId: payload.tenantId, targetType: 'ENGINEER', targetId: payload.engineerId, maskHits: masked.hits, now: deps.now },
      );
    } catch (error) {
      if (error instanceof AiCostLimitExceededError) {
        return record({ kind: 'SKIPPED_COST_LIMIT' });
      }
      throw error;
    }
    const text = result.ok ? careerSummaryTextFromOutput(result.output) : '';
    if (!result.ok || text.length === 0 || text.length > CAREER_SUMMARY_TEXT_MAX) {
      return record({ kind: 'FAILED' });
    }
    const provenance = { promptVersion: result.provenance.promptVersion, modelId: result.provenance.modelId };

    // 🔴 `AUTO` でも下書き（決定 A）。承認モードは読むが、書き先は `careerSummaryWriteKind` が `DRAFT` に固定する。
    const kind = careerSummaryWriteKind(await deps.store.readApprovalMode(ctx));
    const saved = await deps.store.write(ctx, {
      engineerId: payload.engineerId,
      inputHash: state.inputHash,
      now: deps.now(),
      result: { kind, text, provenance },
    });
    if (saved === 'STALE') return 'SKIPPED_STALE';
    if (saved === 'NOT_FOUND') return 'NOT_FOUND';
    if (saved === 'CONFLICT') throw new Error('engineer.career-summary: 人材の更新と競合しました');
    return kind;
  };
}

/** 本番の配線（`runtime.ts`）。 */
export function createEngineerCareerSummaryJob(deps: {
  readonly aiClient: ReturnType<typeof createAiClient>;
  readonly models: RoleModelResolver;
  readonly aiDailyCostLimitUsd: string;
  readonly quotaDefaults: TenantQuotaDefaults;
  readonly now: () => Date;
}) {
  return createEngineerCareerSummaryHandler({
    now: deps.now,
    store: createEngineerCareerSummaryStore(deps.quotaDefaults),
    runnerFor: (job) => createRoleRunner({
      client: deps.aiClient,
      usage: createAiUsageRecorder(job),
      costGuard: createAiCostGuard({ job, dailyLimitUsd: deps.aiDailyCostLimitUsd }),
      models: deps.models,
    }),
  });
}
