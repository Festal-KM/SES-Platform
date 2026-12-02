import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedTenantCtx } from '@ses/db';
import type { EngineerCareerSummaryJob, EngineerCareerSummaryJobQueue } from '@ses/connectors';

const state = vi.hoisted(() => ({
  saveState: null as { inputHash: string; empty: boolean; storedHash: string | null } | null,
  request: { kind: 'REQUESTED', inputHash: 'b'.repeat(64) } as { kind: string; inputHash?: string },
  decision: { kind: 'ADOPTED', careerSummary: '・採用した本文' } as { kind: string; careerSummary?: string },
  decideCalls: [] as unknown[],
}));

vi.mock('@ses/db', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    readCareerSummarySaveStateIn: async () => state.saveState,
    requestCareerSummaryDraft: async () => state.request,
    decideCareerSummaryDraft: async (_ctx: unknown, input: unknown) => { state.decideCalls.push(input); return state.decision; },
  };
});

const { configureEngineerCareerSummaryQueue, resetEngineerCareerSummaryQueue } = await import('../jobs/engineer-career-summary-queue');
const { enqueueCareerSummaryAfterSave, planCareerSummaryOnSave, runCareerSummaryDraftCommand } = await import('./career-summary');
const { ConflictError, NotFoundError } = await import('../api/errors');
const { HostOnlyContextError } = await import('@ses/db');

const TENANT = '01930000-0000-7000-8000-0000000000a1';
const ENGINEER = '01930000-0000-7000-8000-0000000000e1';
const HASH = 'a'.repeat(64);

const host = { tenantId: TENANT, userId: 'u1', partnerCompanyId: null, role: 'SALES', deviceKind: 'DESKTOP' } as unknown as AuthenticatedTenantCtx;
const partner = { ...host, partnerCompanyId: '01930000-0000-7000-8000-0000000000c1', role: 'PARTNER_SALES' } as unknown as AuthenticatedTenantCtx;

function fakeQueue(firstOutcome: 'ENQUEUED' | 'BLOCKED_BY_FAILED_JOB' = 'ENQUEUED') {
  const jobs: EngineerCareerSummaryJob[] = [];
  const removed: unknown[] = [];
  let first = true;
  const queue: EngineerCareerSummaryJobQueue = {
    async enqueue(job) {
      jobs.push(job);
      const outcome = first ? firstOutcome : 'ENQUEUED';
      first = false;
      return outcome;
    },
    async removeFailedJob(job) { removed.push(job); return 'REMOVED'; },
  };
  return { queue, jobs, removed };
}

beforeEach(() => {
  resetEngineerCareerSummaryQueue();
  state.saveState = { inputHash: HASH, empty: false, storedHash: null };
  state.request = { kind: 'REQUESTED', inputHash: HASH };
  state.decision = { kind: 'ADOPTED', careerSummary: '・採用した本文' };
  state.decideCalls = [];
});

describe('保存のあとに経歴サマリの下書きを積む', () => {
  it('入力が変わっていれば積む（本文・経歴はキューに載せない）', async () => {
    const plan = await planCareerSummaryOnSave({} as never, host, ENGINEER);
    expect(plan).toEqual({ engineerId: ENGINEER, inputHash: HASH });
    const { queue, jobs } = fakeQueue();
    configureEngineerCareerSummaryQueue(queue);
    await enqueueCareerSummaryAfterSave(host, plan);
    expect(jobs).toEqual([{ tenantId: TENANT, engineerId: ENGINEER, inputHash: HASH, trigger: 'SAVE' }]);
  });

  it('🔴 前回と同じ入力・材料なし・取引先の利用者・取引先の人材では積まない', async () => {
    state.saveState = { inputHash: HASH, empty: false, storedHash: HASH };
    expect(await planCareerSummaryOnSave({} as never, host, ENGINEER)).toBeNull();
    state.saveState = { inputHash: HASH, empty: true, storedHash: null };
    expect(await planCareerSummaryOnSave({} as never, host, ENGINEER)).toBeNull();
    state.saveState = { inputHash: HASH, empty: false, storedHash: null };
    expect(await planCareerSummaryOnSave({} as never, partner, ENGINEER)).toBeNull();
    state.saveState = null;
    expect(await planCareerSummaryOnSave({} as never, host, ENGINEER)).toBeNull();
  });

  it('積めなくても保存（コミット済み）を失敗にしない', async () => {
    configureEngineerCareerSummaryQueue({
      async enqueue() { throw new Error('redis down'); },
      async removeFailedJob() { return 'NOT_FOUND'; },
    });
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(enqueueCareerSummaryAfterSave(host, { engineerId: ENGINEER, inputHash: HASH })).resolves.toBeUndefined();
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});

describe('下書きの採用・破棄・再作成（POST /api/engineers/{id}/career-summary-draft）', () => {
  const meta = { ipAddress: null, now: new Date('2026-12-02T03:00:00Z') };

  it('採用はサーバの下書きを写した本文を返す（画面から本文を受け取らない）', async () => {
    const result = await runCareerSummaryDraftCommand(host, ENGINEER, { operation: 'ADOPT', generatedAt: '2026-12-02T01:00:00.000Z' }, meta);
    expect(result).toEqual({ status: 'ADOPTED', careerSummary: '・採用した本文' });
    expect(state.decideCalls[0]).toMatchObject({ engineerId: ENGINEER, operation: 'ADOPT', generatedAt: new Date('2026-12-02T01:00:00.000Z') });
  });

  it('見ていた下書きと違えば 409 / 見えない人材は 404', async () => {
    state.decision = { kind: 'CONFLICT' };
    await expect(runCareerSummaryDraftCommand(host, ENGINEER, { operation: 'DISCARD', generatedAt: '2026-12-02T01:00:00.000Z' }, meta)).rejects.toBeInstanceOf(ConflictError);
    state.decision = { kind: 'NOT_FOUND' };
    await expect(runCareerSummaryDraftCommand(host, ENGINEER, { operation: 'DISCARD', generatedAt: '2026-12-02T01:00:00.000Z' }, meta)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('🔴 取引先の利用者は操作できない', async () => {
    await expect(runCareerSummaryDraftCommand(partner, ENGINEER, { operation: 'REQUEST' }, meta)).rejects.toBeInstanceOf(HostOnlyContextError);
  });

  it('再作成の依頼はジョブを積む。前回のジョブが failed で残っていれば消してから積み直す', async () => {
    const { queue, jobs, removed } = fakeQueue('BLOCKED_BY_FAILED_JOB');
    configureEngineerCareerSummaryQueue(queue);
    await expect(runCareerSummaryDraftCommand(host, ENGINEER, { operation: 'REQUEST' }, meta)).resolves.toEqual({ status: 'REQUESTED' });
    expect(jobs).toHaveLength(2);
    expect(jobs[0]).toEqual({ tenantId: TENANT, engineerId: ENGINEER, inputHash: HASH, trigger: 'REQUEST' });
    expect(removed).toHaveLength(1);
  });

  it('材料が無ければ AI を呼ばずに理由を返す', async () => {
    state.request = { kind: 'NO_INPUT' };
    const { queue, jobs } = fakeQueue();
    configureEngineerCareerSummaryQueue(queue);
    await expect(runCareerSummaryDraftCommand(host, ENGINEER, { operation: 'REQUEST' }, meta)).resolves.toEqual({ status: 'NO_INPUT' });
    expect(jobs).toHaveLength(0);
  });
});
