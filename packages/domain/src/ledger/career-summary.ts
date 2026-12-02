// packages/domain/src/ledger/career-summary.ts
// ✅ 2026-12-02（宮田の指示）: 人材の「経歴サマリ」を AI（`proposal-drafter`）で下書きする際の
//    **入力の組み立て・実行の判定・承認モードの分岐**（純粋関数。I/O を持たない）。
//
// 🔴 AI に渡してよいのは「経歴の行（期間・役割・業務内容・技術）」と「スキル名と経験年数」だけである。
//    型に氏名・イニシャル・性別・生年月日・連絡先・所属・単価・メモ・在住・所属区分の**フィールドが無い**
//    （渡さないのではなく、渡せない。docs/05 §7.8 ③ の構造的除外）。自由文（業務内容など）に混入した
//    PII / 商流は `packages/ai` の `mask()` が落とす（呼び出し側の責務。ここは組み立てるだけ）。
// 🔴 入力のハッシュ（sha256）は `packages/db` が計算する（domain は `node:crypto` を import できない）。
//    ここは**ハッシュの材料**（`careerSummaryHashSource`）だけを決める —— web（保存時の enqueue 判定）と
//    worker（実行時の再判定）が同じ 1 本を通るので、材料の順序がずれて「同じ入力が別ハッシュ」にならない。
import { floorExperienceYears } from '../engineer-skill-years.js';

/** AI に渡す経歴の行数の上限（新しい順に採る）。プロンプトの大きさ＝原価を抑えるため。 */
export const CAREER_SUMMARY_MAX_CAREERS = 20;
/** AI に渡すスキルの件数の上限（経験年数の長い順に採る）。 */
export const CAREER_SUMMARY_MAX_SKILLS = 50;
/** 1 行あたりの文字数の上限（超えた分は切り詰める）。 */
export const CAREER_SUMMARY_ROLE_MAX = 100;
export const CAREER_SUMMARY_DESCRIPTION_MAX = 800;
export const CAREER_SUMMARY_TECHNOLOGIES_MAX = 300;
/** 生成された経歴サマリの文字数の上限（`engineers.career_summary_draft` の CHECK と同じ）。 */
export const CAREER_SUMMARY_TEXT_MAX = 2000;

/** 台帳の経歴 1 行のうち、AI に渡してよい 4 項目（`EngineerCareer` の値の列と同じ名前）。 */
export type CareerSummaryCareerSource = {
  readonly periodFrom: string;
  readonly periodTo: string | null;
  readonly role: string;
  readonly description: string;
  readonly technologies: string;
};

/** 台帳のスキル 1 件のうち、AI に渡してよい 2 項目（スキル名は辞書の正規名）。 */
export type CareerSummarySkillSource = {
  readonly name: string;
  readonly yearsOfExperience: number;
};

export type CareerSummaryCareerFact = {
  readonly periodFrom: string;
  /** `null` = 現在も従事中。 */
  readonly periodTo: string | null;
  readonly role: string;
  readonly description: string;
  readonly technologies: string;
};

export type CareerSummarySkillFact = {
  readonly name: string;
  /** 1 年単位・切り捨て（全画面の規則と同じ。`floorExperienceYears`）。 */
  readonly years: number;
};

/** 🔴 AI に渡す入力の全体。**ここに無いものは AI に届かない。** */
export type CareerSummaryInput = {
  readonly careers: readonly CareerSummaryCareerFact[];
  readonly skills: readonly CareerSummarySkillFact[];
};

function clip(value: string, max: number): string {
  const trimmed = value.trim();
  return trimmed.length <= max ? trimmed : trimmed.slice(0, max);
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * 台帳の値から AI の入力を組み立てる（決定的。入力の並びに依存しない）。
 *
 * - 経歴は新しい順（開始年月の降順 → 終了年月〔従事中が先〕→ 役割 → 業務内容 → 技術）に並べ、先頭から上限件数だけ採る。
 * - スキルは経験年数の降順 → 名前の昇順に並べ、上限件数だけ採る。名前が空のものは捨てる。
 */
export function buildCareerSummaryInput(input: {
  readonly careers: readonly CareerSummaryCareerSource[];
  readonly skills: readonly CareerSummarySkillSource[];
}): CareerSummaryInput {
  const careers = input.careers
    .map((row): CareerSummaryCareerFact => ({
      periodFrom: row.periodFrom,
      periodTo: row.periodTo,
      role: clip(row.role, CAREER_SUMMARY_ROLE_MAX),
      description: clip(row.description, CAREER_SUMMARY_DESCRIPTION_MAX),
      technologies: clip(row.technologies, CAREER_SUMMARY_TECHNOLOGIES_MAX),
    }))
    .filter((row) => row.role.length > 0 || row.description.length > 0 || row.technologies.length > 0)
    .sort((a, b) =>
      compareText(b.periodFrom, a.periodFrom)
      || (a.periodTo === b.periodTo ? 0 : a.periodTo === null ? -1 : b.periodTo === null ? 1 : compareText(b.periodTo, a.periodTo))
      || compareText(a.role, b.role)
      || compareText(a.description, b.description)
      || compareText(a.technologies, b.technologies))
    .slice(0, CAREER_SUMMARY_MAX_CAREERS);

  const skills = input.skills
    .map((skill): CareerSummarySkillFact => ({ name: skill.name.trim(), years: floorExperienceYears(skill.yearsOfExperience) }))
    .filter((skill) => skill.name.length > 0)
    .sort((a, b) => b.years - a.years || compareText(a.name, b.name))
    .slice(0, CAREER_SUMMARY_MAX_SKILLS);

  return { careers, skills };
}

/** 🔴 要約する材料が無い（経歴 0 行かつスキル 0 件）。このときは AI を呼ばない。 */
export function isCareerSummaryInputEmpty(input: CareerSummaryInput): boolean {
  return input.careers.length === 0 && input.skills.length === 0;
}

/**
 * 🔴 ハッシュの材料（= AI に送る事実の JSON そのもの）。キーの順序を固定して直列化する。
 *    送る内容とハッシュの材料を同じ文字列にすることで、「ハッシュは同じなのに送る内容が違う」を作らない。
 */
export function careerSummaryFactsJson(input: CareerSummaryInput): string {
  return JSON.stringify({
    careers: input.careers.map((row) => ({
      periodFrom: row.periodFrom,
      periodTo: row.periodTo,
      role: row.role,
      description: row.description,
      technologies: row.technologies,
    })),
    skills: input.skills.map((skill) => ({ name: skill.name, years: skill.years })),
  });
}

/** ハッシュの材料（版を前置する。材料の形を変えたら版を上げ、既存のハッシュと衝突させない）。 */
export function careerSummaryHashSource(input: CareerSummaryInput): string {
  return `career-summary-input.v1\n${careerSummaryFactsJson(input)}`;
}

/** 生成の契機。`SAVE` = 人材の登録・更新の保存 / `REQUEST` = 利用者の明示的な再作成の依頼。 */
export const CAREER_SUMMARY_TRIGGERS = ['SAVE', 'REQUEST'] as const;
export type CareerSummaryTrigger = (typeof CAREER_SUMMARY_TRIGGERS)[number];

export type CareerSummaryRunDecision =
  | { readonly kind: 'RUN' }
  | { readonly kind: 'SKIP'; readonly reason: 'NO_INPUT' | 'UNCHANGED' | 'STALE' };

/**
 * 🔴 ジョブが AI を呼ぶかどうか（冪等性の判定）。
 *
 * - `NO_INPUT` … 要約する材料が無い。何も書かない。
 * - `STALE`    … enqueue 後に経歴・スキルが変わった（新しい保存が別のジョブを積んでいる）。古い入力で生成しない。
 * - `UNCHANGED`… 保存の契機で、同じ入力から既に生成（または生成を見送り）済み。🔴 同じ入力で 2 度呼ばない。
 *                利用者の明示的な依頼（`REQUEST`）だけが同じ入力での再生成を許す。
 */
export function decideCareerSummaryRun(input: {
  readonly trigger: CareerSummaryTrigger;
  readonly empty: boolean;
  readonly requestedHash: string;
  readonly currentHash: string;
  readonly storedHash: string | null;
}): CareerSummaryRunDecision {
  if (input.empty) return { kind: 'SKIP', reason: 'NO_INPUT' };
  if (input.requestedHash !== input.currentHash) return { kind: 'SKIP', reason: 'STALE' };
  if (input.trigger === 'SAVE' && input.storedHash === input.currentHash) return { kind: 'SKIP', reason: 'UNCHANGED' };
  return { kind: 'RUN' };
}

/**
 * 保存の直後にジョブを積むか（web 側）。🔴 入力が空・前回の生成と同じ入力なら積まない。
 */
export function shouldEnqueueCareerSummaryOnSave(input: {
  readonly empty: boolean;
  readonly currentHash: string;
  readonly storedHash: string | null;
}): boolean {
  return !input.empty && input.currentHash !== input.storedHash;
}

/**
 * `engineers.career_summary_ai_outcome`（TEXT + CHECK）。最後の生成の帰結。
 *
 * - `DRAFT`        … 下書きとして保存した（`career_summary` には書かない）
 * - `ADOPTED` / `DISCARDED` … 利用者が下書きを採用 / 破棄した
 * - `SKIPPED_QUOTA` / `SKIPPED_COST_LIMIT` … 上限のため AI を呼ばなかった（または呼べなかった）
 * - `FAILED`       … AI が失敗した（`AiUsage` に失敗種別が残る）
 *
 * 🔴 「自動で経歴サマリに反映した」帰結は無い（下の `careerSummaryWriteKind`）。
 */
export const CAREER_SUMMARY_AI_OUTCOMES = [
  'DRAFT',
  'ADOPTED',
  'DISCARDED',
  'SKIPPED_QUOTA',
  'SKIPPED_COST_LIMIT',
  'FAILED',
] as const;
export type CareerSummaryAiOutcome = (typeof CAREER_SUMMARY_AI_OUTCOMES)[number];

/**
 * 🔴 生成物の書き先（2026-12-02 レビューの決定 A）。**承認モードが `AUTO` でも下書き（`DRAFT`）にする。**
 *
 * `CLAUDE.md` §12.4 は自動承認を「後から遡って確認・巻き戻しができる」ことを条件にしているが、経歴サマリを
 * 巻き戻す画面がまだ無い。巻き戻せないまま AI が `career_summary` を直接書き換える経路を作らないため、
 * それができるまで `AUTO` は都度承認として扱う（引数で受けるのは、巻き戻しができたときにここだけを変えるため）。
 */
export function careerSummaryWriteKind(mode: 'PER_ITEM' | 'AUTO' | null): 'DRAFT' {
  switch (mode) {
    case 'AUTO': // 巻き戻す画面が無いので都度承認として扱う（§12.4）。
    case 'PER_ITEM':
    case null:
      return 'DRAFT';
  }
}
