// apps/web/lib/engineers/list.test.ts
// ✅ 2026-12-02: 人材サマリ用の値（全スキルの経験年数・公開メモ・内部メモ）は画面の経路だけが読み、
//    `GET /api/engineers`（#15）が返す `listEngineers` の結果には載らないこと（DB はモック）。
import { describe, expect, it, vi } from 'vitest';
import type { AuthenticatedTenantCtx } from '@ses/db';
import { engineerListQuerySchema } from './schemas';

const ENGINEER_A = '01930000-0000-7000-8000-0000000000e1';
const ENGINEER_B = '01930000-0000-7000-8000-0000000000e2';

const state = { selects: [] as Record<string, unknown>[], tenantCalls: 0 };

function engineerRow(id: string) {
  return {
    id,
    ownerPartnerCompanyId: null,
    displayName: '架空 太郎',
    availability: 'STANDBY',
    availableFrom: null,
    unitPriceMin: null,
    unitPriceMax: null,
    prefecture: null,
    remoteMode: null,
    employmentType: 'PROPER',
    residencePrefecture: null,
    officeDaysPerWeek: null,
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  };
}

const fakeDb = {
  engineer: {
    findMany: async (args: { select: Record<string, unknown> }) => {
      state.selects.push(args.select);
      if ('publicMemo' in args.select) {
        return [
          { id: ENGINEER_A, publicMemo: '長期の案件を希望', internalMemo: '社内だけ', careerSummary: '要件定義から参画', initials: 'Y.Y', gender: 'MALE', birthDate: new Date('1997-04-10T00:00:00.000Z'), affiliationKind: 'BP' },
          { id: ENGINEER_B, publicMemo: null, internalMemo: null, careerSummary: null, initials: null, gender: null, birthDate: null, affiliationKind: 'OWN' },
        ];
      }
      return [engineerRow(ENGINEER_A), engineerRow(ENGINEER_B)];
    },
    count: async () => 2,
    findFirst: async () => null,
  },
  engineerSkill: {
    findMany: async () => [
      { engineerId: ENGINEER_A, skillId: 's-go', yearsOfExperience: { toString: () => '1.5' }, skill: { name: 'Go' } },
      { engineerId: ENGINEER_A, skillId: 's-java', yearsOfExperience: { toString: () => '5' }, skill: { name: 'Java' } },
      { engineerId: ENGINEER_A, skillId: 's-aws', yearsOfExperience: { toString: () => '3' }, skill: { name: 'AWS' } },
      { engineerId: ENGINEER_A, skillId: 's-react', yearsOfExperience: { toString: () => '3' }, skill: { name: 'React' } },
    ],
  },
};

vi.mock('@ses/db', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    withTenant: async (_ctx: unknown, fn: (db: unknown) => unknown) => {
      state.tenantCalls += 1;
      return fn(fakeDb);
    },
  };
});

const { listEngineers, listEngineersWithPanels, readEngineerCopySummary } = await import('./list');

const CTX = {
  tenantId: '01930000-0000-7000-8000-0000000000a1',
  partnerCompanyId: null,
  userId: '01930000-0000-7000-8000-0000000000b1',
  role: 'SALES',
} as unknown as AuthenticatedTenantCtx;

const QUERY = engineerListQuerySchema.parse({});

describe('人材サマリ用の値（2026-12-02）', () => {
  it('🔴 `listEngineers`（#15 の応答）はメモの列を読まず、メモ・スキル年数・サマリ用の値を返さない', async () => {
    state.selects = [];
    const view = await listEngineers(CTX, QUERY);
    const json = JSON.stringify(view);
    for (const key of ['publicMemo', 'internalMemo', 'careerSummary', 'initials', 'gender', 'birthDate', 'skillYears', 'panels']) {
      expect(json).not.toContain(key);
    }
    expect(json).not.toContain('要件定義から参画');
    expect(Object.keys(view).sort()).toEqual(['items', 'nextCursor', 'total']);
    expect(
      state.selects.some((select) => ['publicMemo', 'internalMemo', 'careerSummary', 'initials', 'gender', 'birthDate'].some((key) => key in select)),
    ).toBe(false);
    // 一覧の列は従来どおり上位 3 件の名前（経験年数の降順、同順は skillId 昇順）。
    expect(view.items[0]?.primarySkills.map((skill) => skill.name)).toEqual(['Java', 'AWS', 'React']);
    expect(view.items[0]?.moreSkillCount).toBe(1);
  });

  it('`listEngineersWithPanels` は一覧と同じ items に加え、全スキル（年数つき・同じ並び）とメモを返す', async () => {
    const view = await listEngineersWithPanels(CTX, QUERY);
    expect(view.items.map((item) => item.id)).toEqual([ENGINEER_A, ENGINEER_B]);
    expect(view.panels.get(ENGINEER_A)).toEqual({
      skillYears: [
        { name: 'Java', years: 5 },
        { name: 'AWS', years: 3 },
        { name: 'React', years: 3 },
        { name: 'Go', years: 1.5 },
      ],
      publicMemo: '長期の案件を希望',
      internalMemo: '社内だけ',
      careerSummary: '要件定義から参画',
      initials: 'Y.Y',
      gender: 'MALE',
      birthDate: '1997-04-10',
      affiliationKind: 'BP', // ✅ 2026-12-04（所属区分の表示とコピペ用サマリの判定だけに使う）
    });
    expect(view.panels.get(ENGINEER_B)).toEqual({
      skillYears: [], publicMemo: null, internalMemo: null, careerSummary: null, initials: null, gender: null, birthDate: null, affiliationKind: 'OWN',
    });
    // 🔴 items 自体にはメモが載らない（同じ items を API が返しても漏れない）。
    expect(JSON.stringify(view.items)).not.toContain('Memo');
    expect(JSON.stringify(view.items)).not.toContain('careerSummary');
  });
});

describe('人材詳細のコピペ用サマリ（`S-006` 改訂 51）', () => {
  it('🔴 取引先の利用者には返さず、DB にも触れない（コピペ用サマリはホストだけ）', async () => {
    state.tenantCalls = 0;
    const partnerCtx = { ...CTX, partnerCompanyId: '01930000-0000-7000-8000-0000000000c1', role: 'PARTNER_SALES' } as unknown as AuthenticatedTenantCtx;
    expect(await readEngineerCopySummary(partnerCtx, ENGINEER_A, '2026-12-04')).toBeNull();
    expect(state.tenantCalls).toBe(0);
  });

  it('ホストでも見えない（RLS で行が無い）人材は null', async () => {
    state.tenantCalls = 0;
    expect(await readEngineerCopySummary(CTX, ENGINEER_A, '2026-12-04')).toBeNull();
    expect(state.tenantCalls).toBe(1);
  });
});
