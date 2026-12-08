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

/**
 * セクション編集の下書き（すべて入力欄の文字列）。✅ 2026-12-04（改訂 52）: セクションごとに編集する
 * （基本情報 / 稼働情報・営業条件 / 連絡先 / 経歴サマリ）。どのセクションも同じ下書きの形を持ち、
 * `basicPatch` が**変わった項目だけ**を載せる（= そのセクションの項目だけが送られる）。
 * 🔴 `unitPrice` / `desiredUnitPrice` は円（画面は登録と同じく万円で入力し、ここには円で入れる）。
 */
export type BasicDraft = {
  readonly displayName: string;
  readonly initials: string;
  readonly gender: string;
  readonly residencePrefecture: string;
  readonly nearestStation: string;
  readonly availability: string;
  readonly availableFrom: string;
  readonly utilizationRate: string;
  readonly unitPrice: string;
  readonly employmentType: string;
  /** 所属（`OWN` = 自社 / `BP`）。Issue #254 の既定。 */
  readonly affiliationKind: string;
  readonly desiredUnitPrice: string;
  readonly affiliationLabel: string;
  readonly commercialTier: string;
  readonly remoteMode: string;
  readonly officeDaysPerWeek: string;
  readonly preferenceNote: string;
  readonly contactEmail: string;
  readonly contactPhone: string;
  readonly careerSummary: string;
};

export const orNull = (value: string): string | null => (value.trim() === '' ? null : value.trim());
export const numberOrNull = (value: string): number | null => {
  if (value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/** 円 → 万円の入力値（登録画面と同じ。`650000` → `65`、`655000` → `65.5`）。 */
export function yenToMan(yen: string): string {
  const value = numberOrNull(yen);
  return value === null ? '' : String(Math.round(value / 1000) / 10);
}

/** 万円の入力値 → 円。 */
export function manToYen(man: string): string {
  const value = numberOrNull(man);
  return value === null ? '' : String(Math.round(value * 10000));
}

/**
 * 変わった項目だけの `PATCH` body。氏名が空なら `null`（保存させない）。
 * 🔴 所属区分・本人希望単価・所属企業・商流・在住地・最寄り駅は自社の人材だけ（`canUseResidence`）。
 *    取引先の人材では下書きが変わっていても載せない（サーバも拒否する）。
 * 🔴 在住地を変えたら勤務地（`prefecture`）も同じ値にする —— 登録画面と同じ決まり
 *    （勤務地は画面に出さないが、候補検索の「通勤できる」と匿名候補の勤務地が使う）。
 * 🔴 本人希望単価はフリーランス（自社・BP とも）、所属企業・商流は所属が BP のときだけ値を送り、それ以外は `null`
 *    （所属区分を変えたときに古い値を残さない。Issue #254 の既定）。
 */
export function basicPatch(base: BasicDraft, draft: BasicDraft, canUseResidence: boolean): Record<string, unknown> | null {
  if (draft.displayName.trim() === '') return null;
  const patch: Record<string, unknown> = {};
  const changed = (key: keyof BasicDraft): boolean => base[key].trim() !== draft[key].trim();
  if (changed('displayName')) patch.displayName = draft.displayName.trim();
  if (changed('initials')) patch.initials = orNull(draft.initials);
  if (changed('gender')) patch.gender = orNull(draft.gender);
  if (changed('availability') && draft.availability !== '') patch.availability = draft.availability;
  if (changed('availableFrom')) patch.availableFrom = orNull(draft.availableFrom);
  if (changed('utilizationRate')) patch.utilizationRate = numberOrNull(draft.utilizationRate);
  if (changed('unitPrice')) {
    const price = numberOrNull(draft.unitPrice);
    patch.unitPriceMin = price;
    patch.unitPriceMax = price;
  }
  if (changed('remoteMode') || changed('officeDaysPerWeek')) {
    patch.remoteMode = orNull(draft.remoteMode);
    patch.officeDaysPerWeek = draft.remoteMode === 'PARTIAL_REMOTE' ? numberOrNull(draft.officeDaysPerWeek) : null;
  }
  if (changed('preferenceNote')) patch.preferenceNote = orNull(draft.preferenceNote);
  if (changed('contactEmail')) patch.contactEmail = orNull(draft.contactEmail);
  if (changed('contactPhone')) patch.contactPhone = orNull(draft.contactPhone);
  if (changed('careerSummary')) patch.careerSummary = orNull(draft.careerSummary);
  if (canUseResidence) {
    const employmentType = orNull(draft.employmentType) ?? 'PROPER';
    const affiliationKind = orNull(draft.affiliationKind) ?? 'OWN';
    if (changed('employmentType')) patch.employmentType = employmentType;
    if (changed('affiliationKind')) patch.affiliationKind = affiliationKind;
    if (changed('employmentType') || changed('desiredUnitPrice')) {
      patch.desiredUnitPrice = employmentType === 'FREELANCE' ? numberOrNull(draft.desiredUnitPrice) : null;
    }
    if (changed('affiliationKind') || changed('affiliationLabel') || changed('commercialTier')) {
      patch.affiliationLabel = affiliationKind === 'BP' ? orNull(draft.affiliationLabel) : null;
      patch.commercialTier = affiliationKind === 'BP' ? numberOrNull(draft.commercialTier) : null;
    }
    if (changed('residencePrefecture')) {
      patch.residencePrefecture = orNull(draft.residencePrefecture);
      patch.prefecture = orNull(draft.residencePrefecture);
    }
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

/** スキルシートから読んだ経歴の 1 行（`lib/ai-intake/career-rows.ts` の `SheetCareerRow` と同じ形）。 */
export type SheetCareerInput = {
  readonly periodFrom: string;
  readonly periodTo: string | null;
  readonly role: string;
  readonly description: string;
  readonly technologies: string;
};

/** #16 の `careers` の上限（`schemas.ts` の `CAREERS_MAX`）。 */
const SHEET_IMPORT_CAREERS_MAX = 100;

/**
 * ✅ 2026-12-04（宮田の指示「はいの場合、アップロードとともに経歴タブの内容をアップデートする」）:
 * スキルシートから読んだ経歴を、登録済みの経歴に反映した後の全集合。
 *
 * 🔴 **期間（開始月と終了月 / 継続中）が同じ行は、スキルシートの内容で置き換える**（`id` を保つ = 監査では「編集」）。
 *    それ以外の読み取った行は追加する。🔴 **スキルシートに無い登録済みの行は消さない**（手で足した経歴を失わせない）。
 *    暫定（Issue で確認中）。
 * 🔴 上限（100 行）を超える分は追加しない。
 */
export function careersAfterSheetImport(stored: readonly CareerDraftRow[], imported: readonly SheetCareerInput[]) {
  const next: CareerDraftRow[] = [...stored];
  let added = 0;
  let updated = 0;
  const touched = new Set<number>();
  for (const row of imported) {
    const draft: CareerDraftRow = {
      id: null,
      periodFrom: row.periodFrom,
      periodTo: row.periodTo ?? '',
      ongoing: row.periodTo === null,
      role: row.role,
      description: row.description,
      technologies: row.technologies,
    };
    const index = next.findIndex(
      (existing, position) =>
        !touched.has(position) &&
        existing.periodFrom === draft.periodFrom &&
        (existing.ongoing ? draft.ongoing : !draft.ongoing && existing.periodTo === draft.periodTo),
    );
    if (index >= 0) {
      const existing = next[index] as CareerDraftRow;
      touched.add(index);
      if (existing.role.trim() === draft.role && existing.description.trim() === draft.description && existing.technologies.trim() === draft.technologies) continue;
      next[index] = { ...draft, id: existing.id };
      updated += 1;
    } else if (next.length < SHEET_IMPORT_CAREERS_MAX) {
      touched.add(next.length);
      next.push(draft);
      added += 1;
    }
  }
  return { careers: next.map(toInput), added, updated };
}
