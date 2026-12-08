// apps/web/lib/ai-intake/merge.ts
// ✅ 2026-12-03（宮田の指示「人材登録画面の UI 改善」§8）: 読み取り結果をフォームへ反映する規則。
//
// 🔴 **入力済みの値を無断で上書きしない。** 空の欄だけを埋め、値が違うときは「候補」として残し、
//    利用者が採用するかを選ぶ（確認が要る欄 = 要確認）。
// 🔴 **テキストとファイルで値が食い違うとき**も同じ扱い（先の情報源〔テキスト〕で埋め、後の情報源の
//    違う値を候補にする）。原文に無い値は作らない（読み取り自体が規則だけで推測しない）。
// 🔴 純関数（画面はこの結果を描くだけ）。

export type IntakeSourceResult = {
  /** 情報源の名前（「貼り付けた文章」/ ファイル名）。候補の出所として画面に出す。 */
  readonly source: string;
  readonly values: Readonly<Record<string, string>>;
  readonly skills: readonly { readonly skillId: string; readonly name: string; readonly years: number | null }[];
};

export type IntakeCandidate = { readonly value: string; readonly source: string };

export type MergeableSkill = { readonly skillId: string; readonly name: string; readonly yearsOfExperience: string; readonly level: string };

export type IntakeMergeInput = {
  readonly values: Readonly<Record<string, string>>;
  readonly skills: readonly MergeableSkill[];
  /** 既に残っている候補（読み直しで消さない。採用・却下は利用者が行う）。 */
  readonly candidates: Readonly<Record<string, readonly IntakeCandidate[]>>;
};

export type IntakeMergeResult = {
  readonly values: Record<string, string>;
  readonly skills: readonly MergeableSkill[];
  /** 値を入れた欄（AI の印を付ける）。スキルを足したら `skills`。 */
  readonly filled: readonly string[];
  /** 欄 → 採用を待つ候補（要確認）。 */
  readonly candidates: Record<string, readonly IntakeCandidate[]>;
};

/** 既定値があるため「空」とみなす値（稼働状況の既定 `WORKING`、所属区分の既定 `PROPER`）。 */
const DEFAULT_VALUES: Readonly<Record<string, string>> = { availability: 'WORKING', employmentType: 'PROPER' };

function isEmpty(field: string, value: string | undefined): boolean {
  return value === undefined || value.trim() === '' || DEFAULT_VALUES[field] === value;
}

export function mergeIntake(current: IntakeMergeInput, sources: readonly IntakeSourceResult[]): IntakeMergeResult {
  const values: Record<string, string> = { ...current.values };
  const candidates: Record<string, IntakeCandidate[]> = {};
  for (const [field, list] of Object.entries(current.candidates)) candidates[field] = [...list];
  const filled: string[] = [];

  const fields = new Set(sources.flatMap((source) => Object.keys(source.values)));
  for (const field of fields) {
    for (const source of sources) {
      const value = source.values[field];
      if (value === undefined || value.trim() === '') continue;
      if (isEmpty(field, values[field]) && !filled.includes(field)) {
        values[field] = value;
        filled.push(field);
        continue;
      }
      if (values[field] === value) continue;
      const list = candidates[field] ?? [];
      if (!list.some((candidate) => candidate.value === value)) list.push({ value, source: source.source });
      candidates[field] = list;
    }
    // 採用済みの値と同じ候補は残さない。
    if (candidates[field] !== undefined) {
      candidates[field] = candidates[field].filter((candidate) => candidate.value !== values[field]);
      if (candidates[field].length === 0) delete candidates[field];
    }
  }

  const skills = [...current.skills];
  let skillsChanged = false;
  for (const source of sources) {
    for (const skill of source.skills) {
      const years = skill.years === null ? '' : String(skill.years);
      const index = skills.findIndex((existing) => existing.skillId === skill.skillId);
      if (index === -1) {
        skills.push({ skillId: skill.skillId, name: skill.name, yearsOfExperience: years, level: '' });
        skillsChanged = true;
      } else if (skills[index]!.yearsOfExperience.trim() === '' && years !== '') {
        skills[index] = { ...skills[index]!, yearsOfExperience: years };
        skillsChanged = true;
      }
    }
  }
  if (skillsChanged) filled.push('skills');

  return { values, skills, filled, candidates };
}
