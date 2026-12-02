// スキルごとの経験年数の下限（`S-005` の検索パネル「経験年数を指定する」。2026-12-02）。
// URL の値は `<skillId>:<年数>` の並びで持ち、DB の述語（`@ses/db`）と画面の条件表示
// （`apps/web`）が同じこの 1 本で読む。🔴 純粋関数（I/O を持たない）。

/**
 * ✅ 2026-12-02（宮田の指示「経験年数は基本 1 年単位で入れる形で OK。1 年以下は切り捨てで丸めて」）:
 * **経験年数は 1 年単位で扱い、端数は切り捨てる**（2.5 年 → 2 年、0.5 年 → 0 年）。
 * 人材のスキル・案件の要件・検索条件の経験年数は、すべてこの 1 本で丸める。
 */
export function floorExperienceYears(value: number): number {
  return Math.floor(value);
}

/** 年数の上限（API 境界の検証と同じ値）。 */
export const ENGINEER_SKILL_YEARS_MAX = 99;

/**
 * 画面で入力された年数 → URL に載せてよい値（1 年単位に切り捨てる）。載せられない値は `null`。
 * 🔴 API 境界（`^\d{1,2}(\.\d)?$` かつ 99 以下）が拒む値を作らない —— 拒まれると一覧は
 *    条件をすべて捨てて先頭へ戻る（`page.tsx`）。
 */
export function normalizeEngineerSkillYears(raw: string): number | null {
  const text = raw.trim();
  if (text === '') return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0) return null;
  const floored = floorExperienceYears(value);
  return floored > ENGINEER_SKILL_YEARS_MAX ? null : floored;
}

/** `<skillId>:<年数>` を 1 つ組み立てる。 */
export function formatEngineerSkillYears(skillId: string, years: number): string {
  return `${skillId}:${String(years)}`;
}

/**
 * `<skillId>:<年数>` の並び → スキルごとの年数。
 * 🔴 `skills` に含まれないスキル・形の崩れた値・負の値は捨てる（同じスキルが重なれば後の値）。
 */
export function parseEngineerSkillYears(
  raw: readonly string[] | undefined,
  skills: readonly string[],
): ReadonlyMap<string, number> {
  const allowed = new Set(skills);
  const result = new Map<string, number>();
  for (const item of raw ?? []) {
    const split = item.lastIndexOf(':');
    if (split <= 0) continue;
    const skillId = item.slice(0, split);
    const text = item.slice(split + 1);
    const years = Number(text);
    if (!allowed.has(skillId) || text.trim() === '' || !Number.isFinite(years) || years < 0) continue;
    // 古い URL の端数（`2.5`）も 1 年単位に切り捨てて読む。
    result.set(skillId, floorExperienceYears(years));
  }
  return result;
}
