import { describe, expect, it } from 'vitest';
import { AiCostLimitExceededError, type AiRoleRunner } from '@ses/ai';
import { careerSummaryRunFacts, createIntakeCareerSummaryHandler } from './intake-career-summary.js';

const TENANT = '01900000-0000-7000-8000-000000000001';
const RUN = '01900000-0000-7000-8000-000000000002';
const FACTS = JSON.stringify({ careers: [{ periodFrom: '2020-04', periodTo: null, role: 'SE', description: '設計と実装 連絡先 a@example.com', technologies: 'Java' }], skills: [{ name: 'Java', years: 5 }] });

function setup(options: { readonly used?: number; readonly runner?: Partial<AiRoleRunner>; readonly input?: unknown } = {}) {
  const finished: unknown[] = [];
  const sent: string[] = [];
  const handler = createIntakeCareerSummaryHandler({
    now: () => new Date('2026-12-03T00:00:00Z'),
    store: { readQuota: () => Promise.resolve({ used: options.used ?? 0, quota: 10 }) },
    runnerFor: () => ({
      runRole: (_spec: unknown, input: { facts: string }) => {
        sent.push(String(input.facts));
        return Promise.resolve({ ok: true, output: { lines: ['設計から実装まで担当', 'Java を中心に 5 年', '要件の整理も経験'] }, provenance: { promptVersion: 'v1', modelId: 'm' } });
      },
      ...options.runner,
    }) as unknown as AiRoleRunner,
    runs: {
      claim: (() => Promise.resolve({ input: options.input ?? { careerSummaryFacts: FACTS, maskHits: 0, inputHash: 'a'.repeat(64) } })) as never,
      finish: ((_ctx: unknown, value: { output?: unknown }) => { finished.push(value.output ?? 'FAILED'); return Promise.resolve({ count: 1 }); }) as never,
    },
  });
  return { handler, finished, sent };
}

describe('✅ 2026-12-03: 登録前の経歴から経歴サマリを作る（intake.career-summary）', () => {
  it('作った文を実行記録に書く。LLM には伏せた後の事実だけを渡す（メールアドレスは届かない）', async () => {
    const { handler, finished, sent } = setup();
    await expect(handler({ tenantId: TENANT, runId: RUN }, 'job-1')).resolves.toBe('COMPLETED');
    expect(finished).toEqual([{ summary: expect.stringContaining('設計から実装まで担当'), role: 'proposal-drafter', promptVersion: 'v1', modelId: 'm', generatedAt: '2026-12-03T00:00:00.000Z' }]);
    expect(sent[0]).not.toContain('a@example.com');
  });

  it('今月の件数の枠が尽きていれば AI を呼ばず、理由を書く', async () => {
    const { handler, finished, sent } = setup({ used: 10 });
    await expect(handler({ tenantId: TENANT, runId: RUN }, 'job-2')).resolves.toBe('SKIPPED_QUOTA');
    expect(finished).toEqual([{ skipped: 'QUOTA' }]);
    expect(sent).toEqual([]);
  });

  it('日次の原価上限なら理由を書く', async () => {
    const { handler, finished } = setup({ runner: { runRole: () => Promise.reject(new AiCostLimitExceededError({ resetAt: new Date(), limitUsd: '1', remainingUsd: '0' })) } as never });
    await expect(handler({ tenantId: TENANT, runId: RUN }, 'job-3')).resolves.toBe('SKIPPED_COST_LIMIT');
    expect(finished).toEqual([{ skipped: 'COST_LIMIT' }]);
  });

  it('形の違う入力（技術名の整理の記録・原文の混入）は受け取らず、失敗として閉じる', async () => {
    expect(() => careerSummaryRunFacts({ skills: ['Java'] })).toThrow();
    expect(() => careerSummaryRunFacts({ careerSummaryFacts: FACTS, maskHits: 0, inputHash: 'a'.repeat(64), original: '山田太郎' })).toThrow();
    const { handler, finished } = setup({ input: { skills: ['Java'] } });
    await expect(handler({ tenantId: TENANT, runId: RUN }, 'job-4')).rejects.toThrow();
    expect(finished).toEqual(['FAILED']);
  });

  it('payload に余計な項目があれば拒む', async () => {
    const { handler } = setup();
    await expect(handler({ tenantId: TENANT, runId: RUN, facts: 'x' }, 'job-5')).rejects.toThrow();
  });
});
