// apps/web/lib/engineers/detail-edit-payload.ts
// ✅ 2026-12-04（docs/04 §S-006 改訂 51）: その場編集が `PATCH /api/engineers/{id}`（#16）に載せる body を作る純粋関数。
// 画面（クライアント部品）から切り出し、単体テストで固定する（`detail-edit-payload.test.ts`）。
// 🔴 #16 は「未指定 = 変更しない」。基本情報は変わった項目だけを載せる。スキル・経歴は置き換え（送った集合が保存後のすべて）。
// 🔴 所属区分・在住・最寄り駅はホストの人材だけ（`canUseResidence`）。取引先の人材ではこの 3 つを一切載せない。
/** 経歴ドロワーの 1 行（`app/(main)/engineers/_form/career-values.ts` の `EngineerFormCareer` と同じ形のうち、送る項目）。 */
export type CareerDraftRow = {
  readonly id: string | null;
  readonly periodFrom: string;
  readonly periodTo: string;
  readonly ongoing: boolean;
  readonly role: string;
  readonly description: string;
  readonly technologies: string;
};

export type BasicDraft = {
  readonly displayName: string;
  readonly unitPrice: string;
  readonly availableFrom: string;
  readonly prefecture: string;
  readonly remoteMode: string;
  readonly officeDaysPerWeek: string;
  readonly employmentType: string;
  readonly initials: string;
  readonly gender: string;
  readonly residencePrefecture: string;
  readonly nearestStation: string;
  readonly preferenceNote: string;
  readonly careerSummary: string;
};

export const orNull = (value: string): string | null => (value.trim() === '' ? null : value.trim());
export const numberOrNull = (value: string): number | null => {
  if (value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/** 変わった項目だけの `PATCH` body。氏名が空なら `null`（保存させない）。 */
export function basicPatch(base: BasicDraft, draft: BasicDraft, canUseResidence: boolean): Record<string, unknown> | null {
  if (draft.displayName.trim() === '') return null;
  const patch: Record<string, unknown> = {};
  const changed = (key: keyof BasicDraft): boolean => base[key].trim() !== draft[key].trim();
  if (changed('displayName')) patch.displayName = draft.displayName.trim();
  if (changed('unitPrice')) {
    const price = numberOrNull(draft.unitPrice);
    patch.unitPriceMin = price;
    patch.unitPriceMax = price;
  }
  if (changed('availableFrom')) patch.availableFrom = orNull(draft.availableFrom);
  if (changed('prefecture')) patch.prefecture = orNull(draft.prefecture);
  if (changed('remoteMode') || changed('officeDaysPerWeek')) {
    patch.remoteMode = orNull(draft.remoteMode);
    patch.officeDaysPerWeek = draft.remoteMode === 'PARTIAL_REMOTE' ? numberOrNull(draft.officeDaysPerWeek) : null;
  }
  if (changed('initials')) patch.initials = orNull(draft.initials);
  if (changed('gender')) patch.gender = orNull(draft.gender);
  if (changed('preferenceNote')) patch.preferenceNote = orNull(draft.preferenceNote);
  if (changed('careerSummary')) patch.careerSummary = orNull(draft.careerSummary);
  // 🔴 所属区分・在住・最寄り駅はホストの人材だけ（`S-007` の `canUseResidence` と同じ線）。
  if (canUseResidence) {
    if (changed('employmentType')) patch.employmentType = orNull(draft.employmentType) ?? 'PROPER';
    if (changed('residencePrefecture')) patch.residencePrefecture = orNull(draft.residencePrefecture);
    if (changed('nearestStation')) patch.nearestStation = orNull(draft.nearestStation);
  }
  return patch;
}


/** 経歴 1 行を #16 の `careers[]` の形にする（既存行は `id` を付ける = 編集・削除が区別される）。 */
export function toInput(row: CareerDraftRow) {
  return {
    ...(row.id === null ? {} : { id: row.id }),
    periodFrom: row.periodFrom.trim(),
    periodTo: row.ongoing ? null : row.periodTo.trim(),
    role: row.role.trim(),
    description: row.description.trim(),
    technologies: row.technologies.trim(),
  };
}

/** 経歴を 1 行追加・編集した後の全集合（`id` が無い行は追加、ある行は置き換え）。 */
export function careersAfterSave<T extends CareerDraftRow>(stored: readonly T[], draft: T) {
  const next = draft.id === null ? [...stored, draft] : stored.map((row) => (row.id === draft.id ? draft : row));
  return next.map(toInput);
}

/** 経歴を 1 行削除した後の全集合。 */
export function careersAfterDelete(stored: readonly CareerDraftRow[], id: string) {
  return stored.filter((row) => row.id !== id).map(toInput);
}

export type SkillDraftRow = { readonly skillId: string; readonly years: string; readonly level: number | null };
export type FreeSkillDraftRow = { readonly label: string; readonly years: string };

/** スキルの置き換え body（辞書のスキル + 辞書外のスキル。レベルは既存の値を保つ）。 */
export function skillsPayload(
  skills: readonly SkillDraftRow[],
  free: readonly FreeSkillDraftRow[],
  yearsValue: (value: string) => number,
) {
  return {
    skills: skills.map((row) => ({ skillId: row.skillId, yearsOfExperience: yearsValue(row.years), level: row.level })),
    freeSkills: free.map((row) => ({ label: row.label, yearsOfExperience: yearsValue(row.years) })),
  };
}
