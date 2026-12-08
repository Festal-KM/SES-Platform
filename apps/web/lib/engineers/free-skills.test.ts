import { describe, expect, it } from 'vitest';
import { readFreeSkills } from './free-skills';
import { engineerDetailFreeSkillRows } from './detail';
import { updateEngineerBodySchema } from './schemas';

describe('✅ 2026-12-03: 辞書に無いスキル（engineers.free_skills）', () => {
  it('readFreeSkills は形の正しい要素だけを読む（崩れた要素・配列でない値は捨てる）', () => {
    expect(readFreeSkills([{ label: '社内FW', yearsOfExperience: 3 }, { label: 1 }, null, 'x', { label: 'A', yearsOfExperience: '2' }])).toEqual([
      { label: '社内FW', yearsOfExperience: 3 },
    ]);
    expect(readFreeSkills({})).toEqual([]);
    expect(readFreeSkills(null)).toEqual([]);
  });

  it('詳細画面の行は名前と「N 年」の経験年数', () => {
    const rows = engineerDetailFreeSkillRows([{ label: '社内FW', yearsOfExperience: 3 }]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.label).toBe('社内FW');
    expect(rows[0]?.years).toContain('3');
  });

  it('更新で freeSkills を省けば「変えない」（undefined）、[] を送れば全件の削除', () => {
    expect(updateEngineerBodySchema.parse({}).freeSkills).toBeUndefined();
    expect(updateEngineerBodySchema.parse({ freeSkills: [] }).freeSkills).toEqual([]);
  });
});
