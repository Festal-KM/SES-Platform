import { describe, expect, it } from 'vitest';
import { ENGINEER_WORK_STYLE_FILTERS, engineerWorkStyleCriteria, engineerWorkStyleFilterLabel } from './work-style-filter';

describe('自社人材管理の「勤務形態」の検索条件', () => {
  it('選択肢は 常駐可 → 週1〜4回以上出社可能 → フルリモート の順', () => {
    expect(ENGINEER_WORK_STYLE_FILTERS.map(engineerWorkStyleFilterLabel)).toEqual([
      '常駐可',
      '週1回以上出社可能',
      '週2回以上出社可能',
      '週3回以上出社可能',
      '週4回以上出社可能',
      'フルリモート',
    ]);
  });

  it('週N回以上は出社回数の下限に、常駐可・フルリモートは勤務形態の等値に写す', () => {
    expect(engineerWorkStyleCriteria('OFFICE_2')).toEqual({ officeDaysMin: 2 });
    expect(engineerWorkStyleCriteria('ONSITE_ONLY')).toEqual({ workStyleRemote: 'ONSITE_ONLY' });
    expect(engineerWorkStyleCriteria('FULL_REMOTE')).toEqual({ workStyleRemote: 'FULL_REMOTE' });
    // 🔴 `remote` を返さない（`?remote=` を上書きしない）。
    expect(engineerWorkStyleCriteria('ONSITE_ONLY')).not.toHaveProperty('remote');
    expect(engineerWorkStyleCriteria(undefined)).toEqual({});
  });
});
