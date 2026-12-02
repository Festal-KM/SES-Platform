// スキルごとの経験年数の下限（`S-005` の検索パネル「経験年数を指定する」。2026-12-02）。
// URL の値は `<skillId>:<年数>` の並びで持ち、DB の述語（`@ses/db`）と画面の条件表示
// （`apps/web`）が同じこの 1 本で読む。🔴 純粋関数（I/O を持たない）。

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
    result.set(skillId, years);
  }
  return result;
}
