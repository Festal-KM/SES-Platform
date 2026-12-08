import { describe, expect, it } from 'vitest';
import { linkIntakeCareerSummaryIn } from './engineer-career-summary.js';

const HASH = 'b'.repeat(64);
const OUTPUT = { summary: '設計から実装まで担当', role: 'proposal-drafter', promptVersion: 'v1', modelId: 'claude-x', generatedAt: '2026-12-03T00:00:00.000Z' };

function fakeDb(run: { input: unknown; output: unknown } | null) {
  const updates: { where: unknown; data: Record<string, unknown> }[] = [];
  const queries: unknown[] = [];
  const db = {
    intakeAiRun: { findFirst: (args: unknown) => { queries.push(args); return Promise.resolve(run); } },
    engineer: { updateMany: (args: { where: unknown; data: Record<string, unknown> }) => { updates.push(args); return Promise.resolve({ count: 1 }); } },
  };
  return { db: db as never, updates, queries };
}
const base = { engineerId: 'e1', requestedBy: 'u1', runId: 'r1', now: new Date('2026-12-03T01:00:00Z') };

describe('✅ 2026-12-03: 登録画面の「AIで生成」の文を人材に結び付ける', () => {
  it('生成した文のままなら出所と ADOPTED、入力のハッシュを残す（自動生成をもう一度走らせない）', async () => {
    const { db, updates, queries } = fakeDb({ input: { inputHash: HASH }, output: OUTPUT });
    await expect(linkIntakeCareerSummaryIn(db, { ...base, careerSummary: ' 設計から実装まで担当 ' })).resolves.toBe('ADOPTED');
    expect(queries[0]).toMatchObject({ where: { id: 'r1', requestedBy: 'u1', status: 'COMPLETED' } });
    expect(updates[0]!.data).toMatchObject({ careerSummaryAiRole: 'proposal-drafter', careerSummaryAiPromptVersion: 'v1', careerSummaryAiModel: 'claude-x', careerSummaryAiInputHash: HASH, careerSummaryAiOutcome: 'ADOPTED' });
    expect(updates[0]!.where).toMatchObject({ id: 'e1', ownerPartnerCompanyId: null });
  });

  it('利用者が直した文は人の文として扱い、ハッシュだけを残す', async () => {
    const { db, updates } = fakeDb({ input: { inputHash: HASH }, output: OUTPUT });
    await expect(linkIntakeCareerSummaryIn(db, { ...base, careerSummary: '直した文' })).resolves.toBe('HASH_ONLY');
    expect(updates[0]!.data).toEqual({ careerSummaryAiInputHash: HASH });
  });

  it('本人の完了済みの記録が無い・形が違う記録は何もしない', async () => {
    for (const run of [null, { input: { skills: ['Java'] }, output: { skills: ['Java'] } }, { input: { inputHash: HASH }, output: { skipped: 'QUOTA' } }]) {
      const { db, updates } = fakeDb(run);
      await expect(linkIntakeCareerSummaryIn(db, { ...base, careerSummary: '設計から実装まで担当' })).resolves.toBe('IGNORED');
      expect(updates).toEqual([]);
    }
  });
});
