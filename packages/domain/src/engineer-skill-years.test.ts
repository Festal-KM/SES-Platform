import { describe, expect, it } from 'vitest';
import { formatEngineerSkillYears, normalizeEngineerSkillYears, parseEngineerSkillYears } from './engineer-skill-years.js';

const A = '01930000-0000-7000-8000-00000000000a';
const B = '01930000-0000-7000-8000-00000000000b';

describe('スキルごとの経験年数', () => {
  it('組み立てた値を読み戻せる', () => {
    expect([...parseEngineerSkillYears([formatEngineerSkillYears(A, 2.5)], [A])]).toEqual([[A, 2.5]]);
  });

  it('🔴 選ばれていないスキル・崩れた値・負の値・空の年数は捨てる', () => {
    expect(parseEngineerSkillYears([`${B}:3`, 'x', `${A}:-1`, `${A}:`, ':3'], [A]).size).toBe(0);
  });

  it('同じスキルが重なれば後の値を使う', () => {
    expect(parseEngineerSkillYears([`${A}:1`, `${A}:4`], [A]).get(A)).toBe(4);
  });
});

describe('画面の入力値の正規化', () => {
  it('小数 1 桁に丸め、空欄・負・99 超・数でない値は載せない', () => {
    expect(normalizeEngineerSkillYears('2.25')).toBe(2.3);
    expect(normalizeEngineerSkillYears(' 3 ')).toBe(3);
    expect(normalizeEngineerSkillYears('99')).toBe(99);
    for (const raw of ['', '-1', '100', 'abc']) expect(normalizeEngineerSkillYears(raw)).toBeNull();
  });
});
