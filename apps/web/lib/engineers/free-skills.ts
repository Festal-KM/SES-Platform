// apps/web/lib/engineers/free-skills.ts
// ✅ 2026-12-03（宮田の指示「名前と経験年数ごと保存する」）: `engineers.free_skills`（JSON）の読み方。
// 🔴 検索・マッチング・匿名候補・提案の凍結・AI 入力には使わない（辞書に正規化されていないため）。

/** ✅ 2026-12-03: 辞書に無いスキル 1 件。 */
export type EngineerFreeSkill = { readonly label: string; readonly yearsOfExperience: number };

/** DB の JSON を読む（形の崩れた要素は捨てる。書き込みは API 境界の Zod が守る）。 */
export function readFreeSkills(value: unknown): readonly EngineerFreeSkill[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: unknown) => {
    if (typeof item !== 'object' || item === null) return [];
    const { label, yearsOfExperience } = item as { label?: unknown; yearsOfExperience?: unknown };
    return typeof label === 'string' && typeof yearsOfExperience === 'number' ? [{ label, yearsOfExperience }] : [];
  });
}
