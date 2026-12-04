// tests/isolation/engineer-career-summary.test.ts
// ✅ 2026-12-02（宮田の指示）: 人材の経歴サマリの AI 下書き（`proposal-drafter`）の実 DB での確認。
//
// - 保存（#16）のコミット後に、ホストの自社人材だけジョブを積む（取引先の保存では積まない）
// - ジョブの書き込み: 都度承認は下書きだけ（経歴サマリを変えない）/ 自動承認は経歴サマリを書き直前の値を残す /
//   入力が変わっていたら書かない / 人材の更新日を動かさない
// - 取引先の人材はジョブから見えない（生成の対象外）
// - 採用・破棄は見ていた下書き（生成日時）と一致するときだけ。監査ログには操作と列名だけ（本文を載せない）
// - 下書きは #17（詳細）に載らない / CHECK 制約
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  configureTenantDb,
  disconnectTenantDb,
  readCareerSummaryJobState,
  systemTenantCtx,
  writeCareerSummaryJobResult,
  type AuthenticatedTenantCtx,
  type TenantIdentity,
  type TenantRole,
} from '@ses/db';
import type { EngineerCareerSummaryJob, EngineerCareerSummaryJobQueue } from '@ses/connectors';
import { createUnextendedClient, type UnextendedClient } from '@ses/db/testing';
import { ISOLATION_SEED_IDS, runSeed } from '@ses/db/seed';
import { startIsolationDatabase, type IsolationDatabase } from './support/postgres.js';

const SETUP_TIMEOUT_MS = 600_000;
const NOW = new Date('2026-12-02T00:00:00.000Z');
const META = { deviceKind: 'api', ipAddress: '203.0.113.91' } as const;

const requireTenantCtxMock = vi.fn<() => Promise<AuthenticatedTenantCtx>>();
vi.mock('../../apps/web/lib/auth/session', () => ({
  requireTenantCtx: () => requireTenantCtxMock(),
  readRequestMeta: async () => META,
}));

const { buildTenantCtx } = await import('../../apps/web/lib/auth/tenant-context');
const engineerRoute = await import('../../apps/web/app/api/(main)/engineers/[id]/route');
const draftRoute = await import('../../apps/web/app/api/(main)/engineers/[id]/career-summary-draft/route');
const { configureEngineerCareerSummaryQueue, resetEngineerCareerSummaryQueue } = await import(
  '../../apps/web/lib/jobs/engineer-career-summary-queue'
);

const TENANT_1 = ISOLATION_SEED_IDS.tenants[0];
const PARTNER_1_1 = TENANT_1.partners[0];
const HOST_ENGINEER = TENANT_1.hostEngineerId;
const PARTNER_ENGINEER = PARTNER_1_1.engineerId;

const HOST_1: TenantIdentity = { tenantId: TENANT_1.tenantId, partnerCompanyId: null, userId: TENANT_1.hostUserId };
const PARTNER_USER_1: TenantIdentity = {
  tenantId: TENANT_1.tenantId,
  partnerCompanyId: PARTNER_1_1.partnerCompanyId,
  userId: PARTNER_1_1.userId,
};

const DRAFT_TEXT = '・業務システムの開発に従事（分離テストの下書き本文）\n・設計から試験まで担当\n・AWS の構築';
const PROVENANCE = { promptVersion: 'proposal-drafter.v1', modelId: 'model-isolation' };

let database: IsolationDatabase;
let admin: UnextendedClient;
let jobs: EngineerCareerSummaryJob[] = [];
let original: { careerSummary: string | null; updatedAt: Date } | null = null;

const fakeQueue: EngineerCareerSummaryJobQueue = {
  async enqueue(job) { jobs.push(job); return 'ENQUEUED'; },
  async removeFailedJob() { return 'NOT_FOUND'; },
};

async function ctxOf(identity: TenantIdentity, role: TenantRole): Promise<AuthenticatedTenantCtx> {
  await admin.membership.updateMany({ where: { tenantId: identity.tenantId, userId: identity.userId }, data: { role } });
  const ctx = await buildTenantCtx({ ...identity, twoFactorVerified: true }, { deviceKind: 'api' });
  if (ctx === null) throw new Error('ctx を作れませんでした（前提の破綻）。');
  return ctx;
}

async function patchEngineer(ctx: AuthenticatedTenantCtx, id: string, body: unknown): Promise<Response> {
  requireTenantCtxMock.mockResolvedValue(ctx);
  return engineerRoute.PATCH(
    new Request(`https://app.test/api/engineers/${id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) },
  );
}

async function postDraft(ctx: AuthenticatedTenantCtx, id: string, body: unknown): Promise<Response> {
  requireTenantCtxMock.mockResolvedValue(ctx);
  return draftRoute.POST(
    new Request(`https://app.test/api/engineers/${id}/career-summary-draft`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) },
  );
}

function jobCtx() {
  return systemTenantCtx(TENANT_1.tenantId, { queue: 'engineer.career-summary', jobId: 'isolation-career-summary' });
}

async function writeDraft() {
  const state = await readCareerSummaryJobState(jobCtx(), HOST_ENGINEER);
  if (state === null) throw new Error('前提の破綻: ホストの人材が見えない');
  const result = await writeCareerSummaryJobResult(jobCtx(), {
    engineerId: HOST_ENGINEER,
    inputHash: state.inputHash,
    now: NOW,
    result: { kind: 'DRAFT', text: DRAFT_TEXT, provenance: PROVENANCE },
  });
  return { state, result };
}

beforeAll(async () => {
  database = await startIsolationDatabase({ seed: 'none' });
  await runSeed({ appEnv: 'development', databaseUrl: database.superuserUrl, preset: 'isolation', reset: true, now: NOW });
  admin = createUnextendedClient(database.superuserUrl);
  configureTenantDb({ datasourceUrl: database.tenantUrl });
  original = await admin.engineer.findUniqueOrThrow({ where: { id: HOST_ENGINEER }, select: { careerSummary: true, updatedAt: true } });
}, SETUP_TIMEOUT_MS);

afterAll(async () => {
  resetEngineerCareerSummaryQueue();
  await disconnectTenantDb();
  await admin?.$disconnect();
  await database?.stop();
});

beforeEach(() => {
  requireTenantCtxMock.mockReset();
  jobs = [];
  configureEngineerCareerSummaryQueue(fakeQueue);
});

afterEach(async () => {
  await admin.membership.updateMany({ where: { userId: TENANT_1.hostUserId }, data: { role: 'SALES' } });
  await admin.membership.updateMany({ where: { userId: PARTNER_1_1.userId }, data: { role: 'PARTNER_SALES' } });
  await admin.engineer.updateMany({
    where: { id: { in: [HOST_ENGINEER, PARTNER_ENGINEER] } },
    data: {
      careerSummaryDraft: null, careerSummaryAiRole: null, careerSummaryAiPromptVersion: null, careerSummaryAiModel: null,
      careerSummaryAiGeneratedAt: null, careerSummaryAiInputHash: null, careerSummaryAiOutcome: null,
      careerSummaryAiOutcomeAt: null,
    },
  });
  if (original !== null) {
    await admin.engineer.update({ where: { id: HOST_ENGINEER }, data: { careerSummary: original.careerSummary } });
  }
  await admin.auditLog.deleteMany({ where: { action: { in: ['engineer.update', 'engineer.view', 'engineer_career.create', 'engineer_career.update', 'engineer_career.delete'] } } });
});

describe('保存のあとに積む（#16）', () => {
  it('🔴 ホストが自社人材を保存したらジョブを 1 本積む（キューに本文・経歴を載せない）', async () => {
    const ctx = await ctxOf(HOST_1, 'SALES');
    const response = await patchEngineer(ctx, HOST_ENGINEER, { preferenceNote: '分離テストの保存' });
    expect(response.status).toBe(200);
    const body = await response.json() as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(['careers', 'id']);
    expect(jobs).toHaveLength(1);
    expect(Object.keys(jobs[0]!).sort()).toEqual(['engineerId', 'inputHash', 'tenantId', 'trigger']);
    expect(jobs[0]).toMatchObject({ tenantId: TENANT_1.tenantId, engineerId: HOST_ENGINEER, trigger: 'SAVE' });
  });

  it('🔴 前回生成と同じ入力なら積まない', async () => {
    await writeDraft();
    const ctx = await ctxOf(HOST_1, 'SALES');
    expect((await patchEngineer(ctx, HOST_ENGINEER, { preferenceNote: '分離テストの保存 2' })).status).toBe(200);
    expect(jobs).toHaveLength(0);
  });

  it('🔴 取引先の利用者が自社の人材を保存しても積まない（生成の対象外）', async () => {
    const ctx = await ctxOf(PARTNER_USER_1, 'PARTNER_SALES');
    expect((await patchEngineer(ctx, PARTNER_ENGINEER, { preferenceNote: '取引先の保存' })).status).toBe(200);
    expect(jobs).toHaveLength(0);
  });
});

describe('ジョブの書き込み', () => {
  it('🔴 取引先の人材はジョブの文脈から見えない', async () => {
    expect(await readCareerSummaryJobState(jobCtx(), PARTNER_ENGINEER)).toBeNull();
  });

  it('🔴 都度承認: 下書きと出所だけを書き、経歴サマリと更新日を変えない', async () => {
    const before = await admin.engineer.findUniqueOrThrow({ where: { id: HOST_ENGINEER } });
    const { state, result } = await writeDraft();
    expect(result).toBe('SAVED');
    const after = await admin.engineer.findUniqueOrThrow({ where: { id: HOST_ENGINEER } });
    expect(after.careerSummary).toBe(before.careerSummary);
    expect(after.updatedAt.getTime()).toBe(before.updatedAt.getTime());
    expect(after).toMatchObject({
      careerSummaryDraft: DRAFT_TEXT,
      careerSummaryAiOutcome: 'DRAFT',
      careerSummaryAiRole: 'proposal-drafter',
      careerSummaryAiPromptVersion: 'proposal-drafter.v1',
      careerSummaryAiModel: 'model-isolation',
      careerSummaryAiInputHash: state.inputHash,
    });
  });

  it('🔴 入力が変わっていたら書かない（STALE）', async () => {
    const result = await writeCareerSummaryJobResult(jobCtx(), {
      engineerId: HOST_ENGINEER, inputHash: 'f'.repeat(64), now: NOW,
      result: { kind: 'DRAFT', text: DRAFT_TEXT, provenance: PROVENANCE },
    });
    expect(result).toBe('STALE');
    expect((await admin.engineer.findUniqueOrThrow({ where: { id: HOST_ENGINEER } })).careerSummaryDraft).toBeNull();
  });

  it('🔴 下書きの書き込みは監査ログを書かず、経歴サマリにも触れない（AI が経歴サマリを直接書く経路は無い。決定 A）', async () => {
    await admin.engineer.update({ where: { id: HOST_ENGINEER }, data: { careerSummary: '手で書いた要約' } });
    expect((await writeDraft()).result).toBe('SAVED');
    const after = await admin.engineer.findUniqueOrThrow({ where: { id: HOST_ENGINEER } });
    expect(after.careerSummary).toBe('手で書いた要約');
    expect(after.careerSummaryDraft).toBe(DRAFT_TEXT);
    expect(await admin.auditLog.count({ where: { action: 'engineer.update', targetId: HOST_ENGINEER } })).toBe(0);
  });

  it('🔴 同じ入力の未決の下書きがあれば、失敗・見送りで下書きと出所を消さない（§12.3）', async () => {
    const { state } = await writeDraft();
    const before = await admin.engineer.findUniqueOrThrow({ where: { id: HOST_ENGINEER } });
    for (const kind of ['FAILED', 'SKIPPED_QUOTA', 'SKIPPED_COST_LIMIT'] as const) {
      const result = await writeCareerSummaryJobResult(jobCtx(), {
        engineerId: HOST_ENGINEER, inputHash: state.inputHash, now: new Date('2026-12-02T05:00:00.000Z'), result: { kind },
      });
      expect(result).toBe('KEPT_DRAFT');
    }
    const after = await admin.engineer.findUniqueOrThrow({ where: { id: HOST_ENGINEER } });
    expect(after).toMatchObject({
      careerSummaryDraft: DRAFT_TEXT,
      careerSummaryAiOutcome: 'DRAFT',
      careerSummaryAiRole: 'proposal-drafter',
      careerSummaryAiPromptVersion: 'proposal-drafter.v1',
      careerSummaryAiModel: 'model-isolation',
      careerSummaryAiInputHash: state.inputHash,
    });
    expect(after.careerSummaryAiGeneratedAt?.getTime()).toBe(NOW.getTime());
    expect(after.careerSummaryAiOutcomeAt?.getTime()).toBe(before.careerSummaryAiOutcomeAt?.getTime());
  });

  it('入力が変わった後の古い下書きは、失敗の記録で消す（出所の列は最後の生成物の記録として残す）', async () => {
    const { state } = await writeDraft();
    await admin.engineer.update({ where: { id: HOST_ENGINEER }, data: { careerSummaryAiInputHash: 'e'.repeat(64) } });
    const result = await writeCareerSummaryJobResult(jobCtx(), {
      engineerId: HOST_ENGINEER, inputHash: state.inputHash, now: NOW, result: { kind: 'FAILED' },
    });
    expect(result).toBe('SAVED');
    const after = await admin.engineer.findUniqueOrThrow({ where: { id: HOST_ENGINEER } });
    expect(after.careerSummaryDraft).toBeNull();
    expect(after.careerSummaryAiOutcome).toBe('FAILED');
    expect(after.careerSummaryAiInputHash).toBe(state.inputHash);
    expect(after.careerSummaryAiPromptVersion).toBe('proposal-drafter.v1');
  });

  it('🔴 伏せる値に本人希望単価（仕入れ値）が入る（2026-12-04。§3.2 単価を LLM に渡さない）', async () => {
    const before = await admin.engineer.findUniqueOrThrow({ where: { id: HOST_ENGINEER }, select: { desiredUnitPrice: true, employmentType: true } });
    await admin.engineer.update({ where: { id: HOST_ENGINEER }, data: { employmentType: 'FREELANCE', desiredUnitPrice: 612345 } });
    try {
      const state = await readCareerSummaryJobState(jobCtx(), HOST_ENGINEER);
      expect(state?.maskValues.unitPrices).toContain('612345');
    } finally {
      await admin.engineer.update({ where: { id: HOST_ENGINEER }, data: before });
    }
  });

  it('上限で止めた帰結は下書きを残さず理由だけを書く', async () => {
    const state = await readCareerSummaryJobState(jobCtx(), HOST_ENGINEER);
    await writeCareerSummaryJobResult(jobCtx(), { engineerId: HOST_ENGINEER, inputHash: state!.inputHash, now: NOW, result: { kind: 'SKIPPED_QUOTA' } });
    const after = await admin.engineer.findUniqueOrThrow({ where: { id: HOST_ENGINEER } });
    expect(after.careerSummaryAiOutcome).toBe('SKIPPED_QUOTA');
    expect(after.careerSummaryDraft).toBeNull();
    expect(after.careerSummaryAiRole).toBeNull();
  });
});

describe('採用・破棄（POST /api/engineers/{id}/career-summary-draft）', () => {
  it('🔴 採用: 下書きを経歴サマリに写し、下書きを消し、監査ログには操作と列名だけを残す', async () => {
    await writeDraft();
    const ctx = await ctxOf(HOST_1, 'SALES');
    const response = await postDraft(ctx, HOST_ENGINEER, { operation: 'ADOPT', generatedAt: NOW.toISOString() });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ADOPTED', careerSummary: DRAFT_TEXT });
    const after = await admin.engineer.findUniqueOrThrow({ where: { id: HOST_ENGINEER } });
    expect(after.careerSummary).toBe(DRAFT_TEXT);
    expect(after.careerSummaryDraft).toBeNull();
    expect(after.careerSummaryAiOutcome).toBe('ADOPTED');
    const audits = await admin.auditLog.findMany({ where: { action: 'engineer.update', targetId: HOST_ENGINEER } });
    const raw = JSON.stringify(audits);
    expect(raw).toContain('CAREER_SUMMARY_DRAFT_ADOPT');
    expect(raw).toContain('careerSummary');
    // 🔴 AI の生成物を扱う操作なので出所を添える（本文は載せない）。
    expect(audits[0]?.summary).toMatchObject({
      role: 'proposal-drafter',
      promptVersion: 'proposal-drafter.v1',
      modelId: 'model-isolation',
      generatedAt: NOW.toISOString(),
    });
    expect(raw).not.toContain('業務システム');
  });

  it('🔴 見ていた下書きと生成日時が違えば 409（二重の採用・再生成後の採用を防ぐ）', async () => {
    await writeDraft();
    const ctx = await ctxOf(HOST_1, 'SALES');
    const response = await postDraft(ctx, HOST_ENGINEER, { operation: 'ADOPT', generatedAt: '2026-12-01T00:00:00.000Z' });
    expect(response.status).toBe(409);
    expect((await admin.engineer.findUniqueOrThrow({ where: { id: HOST_ENGINEER } })).careerSummaryDraft).toBe(DRAFT_TEXT);
  });

  it('破棄: 下書きだけを消す（経歴サマリは変えない）', async () => {
    const before = await admin.engineer.findUniqueOrThrow({ where: { id: HOST_ENGINEER } });
    await writeDraft();
    const ctx = await ctxOf(HOST_1, 'SALES');
    expect((await postDraft(ctx, HOST_ENGINEER, { operation: 'DISCARD', generatedAt: NOW.toISOString() })).status).toBe(200);
    const after = await admin.engineer.findUniqueOrThrow({ where: { id: HOST_ENGINEER } });
    expect(after.careerSummary).toBe(before.careerSummary);
    expect(after.careerSummaryDraft).toBeNull();
    expect(after.careerSummaryAiOutcome).toBe('DISCARDED');
  });

  it('🔴 取引先の利用者は 403/404（ロールで拒否）、閲覧専用は拒否、本文を受け取らない', async () => {
    await writeDraft();
    const partner = await ctxOf(PARTNER_USER_1, 'PARTNER_ADMIN');
    expect([403, 404]).toContain((await postDraft(partner, HOST_ENGINEER, { operation: 'REQUEST' })).status);
    const viewer = await ctxOf(HOST_1, 'VIEWER');
    expect((await postDraft(viewer, HOST_ENGINEER, { operation: 'DISCARD', generatedAt: NOW.toISOString() })).status).toBe(403);
    const host = await ctxOf(HOST_1, 'SALES');
    expect((await postDraft(host, HOST_ENGINEER, { operation: 'ADOPT', generatedAt: NOW.toISOString(), careerSummary: '差し替え' })).status).toBe(400);
    expect((await admin.engineer.findUniqueOrThrow({ where: { id: HOST_ENGINEER } })).careerSummaryDraft).toBe(DRAFT_TEXT);
  });

  it('再作成の依頼はジョブを積む（取引先の人材は 404）', async () => {
    const ctx = await ctxOf(HOST_1, 'SALES');
    expect((await postDraft(ctx, HOST_ENGINEER, { operation: 'REQUEST' })).status).toBe(200);
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({ engineerId: HOST_ENGINEER, trigger: 'REQUEST' });
    expect((await postDraft(ctx, PARTNER_ENGINEER, { operation: 'REQUEST' })).status).toBe(404);
  });
});

describe('漏れない', () => {
  it('🔴 下書きは #17（詳細）に載らない', async () => {
    await writeDraft();
    const ctx = await ctxOf(HOST_1, 'SALES');
    requireTenantCtxMock.mockResolvedValue(ctx);
    const response = await engineerRoute.GET(new Request(`https://app.test/api/engineers/${HOST_ENGINEER}`), {
      params: Promise.resolve({ id: HOST_ENGINEER }),
    });
    expect(response.status).toBe(200);
    const raw = await response.text();
    expect(raw).not.toContain('分離テストの下書き本文');
    expect(raw).not.toContain('careerSummaryDraft');
    expect(raw).not.toContain('careerSummaryAi');
  });

  it('🔴 CHECK: 出所の無い下書き・帰結が DRAFT でない下書きは入らない', async () => {
    await expect(admin.engineer.update({ where: { id: HOST_ENGINEER }, data: { careerSummaryDraft: '出所なし', careerSummaryAiOutcome: 'DRAFT' } })).rejects.toThrow();
    await expect(admin.engineer.update({ where: { id: HOST_ENGINEER }, data: { careerSummaryDraft: '帰結なし' } })).rejects.toThrow();
    await expect(admin.engineer.update({ where: { id: HOST_ENGINEER }, data: { careerSummaryAiOutcome: 'UNKNOWN' } })).rejects.toThrow();
  });

  it('保持期間の削除と同じく下書きだけを消しても CHECK に落ちない', async () => {
    await writeDraft();
    await expect(admin.engineer.update({ where: { id: HOST_ENGINEER }, data: { careerSummaryDraft: null } })).resolves.toBeTruthy();
  });
});
