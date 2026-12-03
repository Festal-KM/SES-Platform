import { describe, expect, it } from 'vitest';
import { freeSkillRows } from './data-export.js';

describe('✅ 2026-12-03: 解約時の返却に辞書外スキルを含める', () => {
  it('engineer_skills.csv の行（source = FREE / level = null）にする', () => {
    expect(freeSkillRows('e1', [{ label: '社内FW', yearsOfExperience: 3 }])).toEqual([
      { engineerId: 'e1', skillName: '社内FW', yearsOfExperience: '3', level: null, source: 'FREE' },
    ]);
  });
  it('形の崩れた要素は捨てる', () => {
    expect(freeSkillRows('e1', [{ label: 'x' }, null, { label: 'ok', yearsOfExperience: 1 }])).toHaveLength(1);
    expect(freeSkillRows('e1', 'not-an-array')).toEqual([]);
  });
});
