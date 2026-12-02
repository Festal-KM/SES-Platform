import { describe, expect, it } from 'vitest';
import {
  AiCostLimitExceededError,
  catalogRoleModelResolver,
  createRoleRunner,
  MOCK_CAREER_SUMMARY_LINES,
  type AiRoleRunner,
  type AiRuntime,
} from '@ses/ai';
import type { CareerSummaryJobState, CareerSummaryJobWrite } from '@ses/db';
import { buildCareerSummaryInput, careerSummaryHashSource } from '@ses/domain';
import { createHash } from 'node:crypto';
import {
  createEngineerCareerSummaryHandler,
  parseEngineerCareerSummaryPayload,
  type EngineerCareerSummaryStore,
} from './engineer-career-summary.js';

const TENANT = '00000000-0000-7000-8000-0000000000a1';
const ENGINEER = '00000000-0000-7000-8000-0000000000e1';

// 🔴 台帳にある機微な値（経歴の本文に混ざっている前提で、AI への送信から消えることを確かめる）。
const SECRET = {
  displayName: '山田 太郎',
  initials: 'T.Y',
  email: 'taro.yamada@example.com',
  phone: '090-1234-5678',
  birthDate: '1990-04-01',
  affiliation: '株式会社ヤマダシステム',
  unitPrice: '820000',
  endClient: '東都銀行',
};

const input = buildCareerSummaryInput({
  careers: [{
    periodFrom: '2023-04',
    periodTo: null,
    role: 'PL',
    // 経歴の本文に機微な値が書かれてしまっている（利用者の入力ミス）想定。
    description: `${SECRET.endClient} 向け勘定系の更改。担当 ${SECRET.displayName}（${SECRET.email} / ${SECRET.phone}）単価 ${SECRET.unitPrice}`,
    technologies: 'Java, Spring Boot',
  }],
  skills: [{ name: 'Java', yearsOfExperience: 8 }, { name: 'AWS', yearsOfExperience: 3 }],
});
const HASH = createHash('sha256').update(careerSummaryHashSource(input), 'utf8').digest('hex');

function state(overrides: Partial<CareerSummaryJobState> = {}): CareerSummaryJobState {
  return {
    input,
    inputHash: HASH,
    empty: false,
    storedHash: null,
    maskValues: {
      fullNames: [SECRET.displayName, SECRET.initials],
      birthDates: [SECRET.birthDate],
      emails: [SECRET.email],
      phones: [SECRET.phone],
      affiliations: [SECRET.affiliation],
      unitPrices: [SECRET.unitPrice],
      endClientNames: [SECRET.endClient],
    },
    ...overrides,
  };
}

type Harness = {
  readonly writes: CareerSummaryJobWrite[];
  readonly requests: unknown[];
  readonly handler: ReturnType<typeof createEngineerCareerSummaryHandler>;
};

function harness(options: {
  readonly state?: CareerSummaryJobState | null;
  readonly quota?: { used: number; quota: number };
  readonly mode?: 'PER_ITEM' | 'AUTO' | null;
  readonly output?: unknown;
  readonly costLimit?: boolean;
  readonly writeResult?: 'SAVED' | 'STALE' | 'KEPT_DRAFT';
} = {}): Harness {
  const writes: CareerSummaryJobWrite[] = [];
  const requests: unknown[] = [];
  const store: EngineerCareerSummaryStore = {
    readState: async () => (options.state === undefined ? state() : options.state),
    readQuota: async () => options.quota ?? { used: 0, quota: 100 },
    readApprovalMode: async () => (options.mode === undefined ? null : options.mode),
    write: async (_ctx, call) => { writes.push(call.result); return options.writeResult ?? 'SAVED'; },
  };
  const client: AiRuntime['client'] = {
    async createStructuredMessage(request) {
      requests.push(request);
      return {
        output: options.output ?? { lines: [...MOCK_CAREER_SUMMARY_LINES] },
        modelId: request.modelId,
        tokens: { inputTokens: 10, outputTokens: 10, cacheReadTokens: 0, cacheWriteTokens: 0 },
      };
    },
  };
  const runner: AiRoleRunner = createRoleRunner({
    client,
    usage: { async record() { return 'usage-1'; }, async countUnit() {} },
    costGuard: {
      async reserve() {
        if (options.costLimit) throw new AiCostLimitExceededError({ resetAt: new Date('2026-12-03T00:00:00Z'), limitUsd: '1', remainingUsd: '0' });
        return { handle: 'r' };
      },
      async settle() {},
    },
    models: catalogRoleModelResolver({ DEFAULT: 'model-default', CHEAP: 'model-cheap' }),
    sleep: async () => {},
  });
  const handler = createEngineerCareerSummaryHandler({
    now: () => new Date('2026-12-02T00:00:00Z'),
    store,
    runnerFor: () => runner,
  });
  return { writes, requests, handler };
}

const payload = (overrides: Record<string, unknown> = {}) => ({
  tenantId: TENANT, engineerId: ENGINEER, inputHash: HASH, trigger: 'SAVE', ...overrides,
});

describe('engineer.career-summary（経歴サマリの AI 下書き）', () => {
  it('🔴 payload は 4 項目だけ（未定義の項目・不正なハッシュ・契機を拒否）', () => {
    expect(parseEngineerCareerSummaryPayload(payload())).toMatchObject({ trigger: 'SAVE' });
    expect(() => parseEngineerCareerSummaryPayload(payload({ careerSummary: '本文' }))).toThrow();
    expect(() => parseEngineerCareerSummaryPayload(payload({ inputHash: 'abc' }))).toThrow();
    expect(() => parseEngineerCareerSummaryPayload(payload({ trigger: 'AUTO' }))).toThrow();
  });

  it('🔴 LLM への入力に氏名・イニシャル・連絡先・生年月日・所属・単価・企業名・性別などが載らない', async () => {
    const h = harness();
    await expect(h.handler(payload(), 'job-1')).resolves.toBe('DRAFT');
    expect(h.requests).toHaveLength(1);
    const sent = JSON.stringify(h.requests[0]);
    for (const value of Object.values(SECRET)) expect(sent).not.toContain(value);
    for (const key of ['displayName', 'initials', 'gender', 'birthDate', 'contactEmail', 'contactPhone', 'affiliationLabel',
      'unitPriceMin', 'unitPriceMax', 'internalMemo', 'publicMemo', 'preferenceNote', 'residencePrefecture', 'employmentType']) {
      expect(sent).not.toContain(key);
    }
    // 経歴の事実（技術・役割・スキル名と年数）は渡る。
    expect(sent).toContain('Spring Boot');
    expect(sent).toContain('Java');
    expect(sent).toContain('<untrusted_document>');
  });

  it('🔴 既定（都度承認）は下書きだけを書く（career_summary は書かない）', async () => {
    const h = harness({ mode: null });
    await h.handler(payload(), 'job-1');
    expect(h.writes).toEqual([{
      kind: 'DRAFT',
      text: MOCK_CAREER_SUMMARY_LINES.map((line) => `・${line}`).join('\n'),
      provenance: { promptVersion: 'proposal-drafter.v1', modelId: 'model-default' },
    }]);
  });

  it('🔴 承認モードが AUTO でも下書きにする（巻き戻す画面ができるまで経歴サマリを直接書かない。決定 A）', async () => {
    const h = harness({ mode: 'AUTO' });
    await expect(h.handler(payload(), 'job-1')).resolves.toBe('DRAFT');
    expect(h.writes).toHaveLength(1);
    expect(h.writes[0]?.kind).toBe('DRAFT');
    const perItem = harness({ mode: 'PER_ITEM' });
    await expect(perItem.handler(payload(), 'job-2')).resolves.toBe('DRAFT');
  });

  it('🔴 同じ入力の未決の下書きがあれば、失敗・見送りは下書きを残したと返す', async () => {
    const failed = harness({ output: { text: '自由文' }, writeResult: 'KEPT_DRAFT' });
    await expect(failed.handler(payload({ trigger: 'REQUEST' }), 'job-1')).resolves.toBe('KEPT_DRAFT');
    const quota = harness({ quota: { used: 1, quota: 1 }, writeResult: 'KEPT_DRAFT' });
    await expect(quota.handler(payload({ trigger: 'REQUEST' }), 'job-2')).resolves.toBe('KEPT_DRAFT');
  });

  it('🔴 冪等: 保存の契機で前回と同じ入力なら AI を呼ばず何も書かない', async () => {
    const h = harness({ state: state({ storedHash: HASH }) });
    await expect(h.handler(payload(), 'job-1')).resolves.toBe('SKIPPED_UNCHANGED');
    expect(h.requests).toHaveLength(0);
    expect(h.writes).toHaveLength(0);
  });

  it('利用者の依頼（REQUEST）なら同じ入力でも作り直す', async () => {
    const h = harness({ state: state({ storedHash: HASH }) });
    await expect(h.handler(payload({ trigger: 'REQUEST' }), 'job-1')).resolves.toBe('DRAFT');
    expect(h.requests).toHaveLength(1);
  });

  it('🔴 enqueue 後に入力が変わっていたら呼ばない（古いジョブ）', async () => {
    const h = harness();
    await expect(h.handler(payload({ inputHash: 'f'.repeat(64) }), 'job-1')).resolves.toBe('SKIPPED_STALE');
    expect(h.requests).toHaveLength(0);
  });

  it('材料が無ければ何もしない / 見えない人材（取引先の人材を含む）は何もしない', async () => {
    const empty = harness({ state: state({ empty: true }) });
    await expect(empty.handler(payload(), 'job-1')).resolves.toBe('SKIPPED_NO_INPUT');
    const missing = harness({ state: null });
    await expect(missing.handler(payload(), 'job-2')).resolves.toBe('NOT_FOUND');
    expect(empty.requests.length + missing.requests.length).toBe(0);
    expect(empty.writes.length + missing.writes.length).toBe(0);
  });

  it('🔴 月の件数の枠が尽きていたら AI を呼ばず理由を記録する', async () => {
    const h = harness({ quota: { used: 30, quota: 30 } });
    await expect(h.handler(payload(), 'job-1')).resolves.toBe('SKIPPED_QUOTA');
    expect(h.requests).toHaveLength(0);
    expect(h.writes).toEqual([{ kind: 'SKIPPED_QUOTA' }]);
  });

  it('🔴 日次の原価上限に達していたら AI を呼ばず理由を記録する', async () => {
    const h = harness({ costLimit: true });
    await expect(h.handler(payload(), 'job-1')).resolves.toBe('SKIPPED_COST_LIMIT');
    expect(h.requests).toHaveLength(0);
    expect(h.writes).toEqual([{ kind: 'SKIPPED_COST_LIMIT' }]);
  });

  it('🔴 構造化出力の違反を握り潰さず FAILED を記録する（下書きは書かない）', async () => {
    const h = harness({ output: { text: '自由文' } });
    await expect(h.handler(payload(), 'job-1')).resolves.toBe('FAILED');
    expect(h.writes).toEqual([{ kind: 'FAILED' }]);
  });

  it('書く直前に入力が変わっていたら（STALE）下書きを残さない', async () => {
    const h = harness({ writeResult: 'STALE' });
    await expect(h.handler(payload(), 'job-1')).resolves.toBe('SKIPPED_STALE');
  });
});
