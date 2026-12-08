import { describe, expect, it } from 'vitest';
import { buildCareerSummaryRunInput, careerSummaryRequestSchema, type CareerSummaryRequest } from './career-summary-run';

const KNOWN = {
  fullNames: ['山田 太郎', 'Y.T'],
  birthDates: ['1990-04-01'],
  emails: ['taro.yamada@example.com'],
  phones: ['090-1234-5678'],
  affiliations: ['株式会社サンプル'],
  unitPrices: ['650000'],
};
const LEAKY = '山田 太郎（Y.T）が株式会社エンドクライアントの案件で、パートナー商事と協業。単価650000円・65万。連絡 taro.yamada@example.com / 090-1234-5678。株式会社サンプル在籍。';

function body(overrides: Partial<CareerSummaryRequest> = {}): CareerSummaryRequest {
  return careerSummaryRequestSchema.parse({
    careers: [{ periodFrom: '2023-04', periodTo: null, role: `PL ${LEAKY}`, description: LEAKY, technologies: `Java ${LEAKY}` }],
    skills: [{ name: 'Java', years: 5, free: false }, { name: '社内FW', years: 2, free: true }],
    known: KNOWN,
    ...overrides,
  });
}

describe('✅ 2026-12-03: 登録前の経歴サマリ — AI に届く入力（web の主たる伏せ処理）', () => {
  const run = buildCareerSummaryRunInput(body(), ['株式会社エンドクライアント', 'パートナー商事']);

  it('氏名・イニシャル・連絡先・所属・単価・エンド企業名・取引先名が 1 つも残らない', () => {
    expect(run).not.toBeNull();
    const facts = run!.careerSummaryFacts;
    for (const leaked of ['山田', '太郎', 'Y.T', 'taro.yamada@example.com', '090-1234-5678', '株式会社サンプル', '650000', '65万', '株式会社エンドクライアント', 'パートナー商事']) {
      expect(facts).not.toContain(leaked);
    }
    expect(run!.maskHits).toBeGreaterThan(0);
  });

  it('経歴の行とスキル以外の欄は入らない（既知値そのものも入らない）', () => {
    const parsed = JSON.parse(run!.careerSummaryFacts) as Record<string, unknown>;
    expect(Object.keys(parsed).sort()).toEqual(['careers', 'skills']);
    expect(Object.keys((parsed.careers as Record<string, unknown>[])[0]!).sort()).toEqual(['description', 'periodFrom', 'periodTo', 'role', 'technologies']);
    expect(run!.careerSummaryFacts).not.toContain('1990-04-01');
    expect(Object.keys(run!).sort()).toEqual(['careerSummaryFacts', 'inputHash', 'maskHits']);
  });

  it('入力のハッシュは辞書のスキルだけで作る（辞書外のスキルを足し引きしても変わらない）', () => {
    const withoutFree = buildCareerSummaryRunInput(body({ skills: [{ name: 'Java', years: 5, free: false }] }), []);
    expect(withoutFree!.inputHash).toBe(run!.inputHash);
    expect(withoutFree!.inputHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('材料が無ければ null（AI を呼ばない）', () => {
    expect(buildCareerSummaryRunInput(body({ careers: [], skills: [] }), [])).toBeNull();
  });
});
