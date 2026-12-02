import { describe, expect, it } from 'vitest';
import { floorExperienceYears, formatEngineerSkillYears, normalizeEngineerSkillYears, parseEngineerSkillYears } from './engineer-skill-years.js';

const A = '01930000-0000-7000-8000-00000000000a';
const B = '01930000-0000-7000-8000-00000000000b';

describe('スキルごとの経験年数', () => {
  it('組み立てた値を読み戻せる', () => {
    expect([...parseEngineerSkillYears([formatEngineerSkillYears(A, 2)], [A])]).toEqual([[A, 2]]);
    // 古い URL の端数は切り捨てて読む。
    expect(parseEngineerSkillYears([`${A}:2.5`], [A]).get(A)).toBe(2);
  });

  it('🔴 選ばれていないスキル・崩れた値・負の値・空の年数は捨てる', () => {
    expect(parseEngineerSkillYears([`${B}:3`, 'x', `${A}:-1`, `${A}:`, ':3'], [A]).size).toBe(0);
  });

  it('同じスキルが重なれば後の値を使う', () => {
    expect(parseEngineerSkillYears([`${A}:1`, `${A}:4`], [A]).get(A)).toBe(4);
  });
});

describe('画面の入力値の正規化', () => {
  it('1 年単位に切り捨て、空欄・負・99 超・数でない値は載せない', () => {
    expect(normalizeEngineerSkillYears('2.9')).toBe(2);
    expect(normalizeEngineerSkillYears('0.5')).toBe(0);
    expect(normalizeEngineerSkillYears(' 3 ')).toBe(3);
    expect(normalizeEngineerSkillYears('99')).toBe(99);
    for (const raw of ['', '-1', '100', 'abc']) expect(normalizeEngineerSkillYears(raw)).toBeNull();
  });
});

describe('経験年数の丸め（1 年単位・切り捨て）', () => {
  it.each([[0.5, 0], [1, 1], [2.5, 2], [2.99, 2], [10, 10]])('%s 年 → %s 年', (input, expected) => {
    expect(floorExperienceYears(input)).toBe(expected);
  });
});
