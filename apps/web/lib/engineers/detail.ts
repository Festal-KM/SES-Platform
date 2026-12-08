// apps/web/lib/engineers/detail.ts
// `S-006` エンジニア詳細の表示値の組み立て（docs/04 §S-006 セクション 1 / 2）。T-05-02。
//
// 🔴 画面（`app/(main)/engineers/[id]/page.tsx`）ではなくここに置く理由: `app/**` は
//    ユニットテストの対象外（`vitest.config.ts` の注記）であり、表示値の決まり方
//    ——「未設定は `—`」「単価は片側だけでも読める形にする」——をテストで固定できる場所が要る。
//    ここは **I/O を持たない純粋関数だけ**で、`@ses/db` にも Prisma にも触れない。
// 🔴 文言は `packages/i18n` が唯一の出所（`CLAUDE.md` §3.5）。本ファイルは**日本語の語を書かない**。
//    数値の桁区切りと範囲記号（`〜`）だけが書式であり、単位・接尾辞はすべて `t()` から引く。
import { floorExperienceYears } from '@ses/domain';
import { t, type MessageKey } from '@ses/i18n';
// 🔴 3 桁区切りと単価レンジの**書式**は機能に属さない共通語彙（`lib/format/number.ts`。T-06-02 で
//    案件詳細〔`S-011`〕も同じ書式を使うようになったため移した）。**語（単位・接尾辞）だけは
//    画面ごとに違う**ので、ここで `packages/i18n` から引いて渡す。
import { formatThousands, formatUnitPriceRange as formatRange } from '../format/number';
import { PREFECTURE_MESSAGE_KEYS } from '../format/prefectures';
import type { PagePrimaryAction } from '../shell/page-trail';
import type { CareerRowView } from './careers';
import type { EngineerDetailView, EngineerSkillView } from './service';
import {
  ENGINEER_AVAILABILITY_MESSAGE_KEYS,
  ENGINEER_CAREER_SOURCE_MESSAGE_KEYS,
  ENGINEER_GENDER_MESSAGE_KEYS,
  ENGINEER_SKILL_LEVEL_MESSAGE_KEYS,
  engineerOwnershipDisplay,
  engineerWorkStyleLabel,
} from './labels';

/** 定義リストの 1 行（`docs/04` §11「1 件の属性の羅列は定義リスト」）。 */
export type EngineerDetailRow = {
  /** `data-testid` と React の `key`。文言ではない。 */
  readonly key: string;
  readonly label: string;
  readonly value: string;
};

/** スキル表の 1 行（`docs/04` §S-006 の基本情報のうちスキル）。 */
export type EngineerDetailSkillRow = {
  readonly skillId: string;
  readonly name: string;
  readonly years: string;
  readonly level: string;
};

/** 未設定（`docs/04` §S-006 の定義リストは空欄にせず `—` を置く）。 */
function none(): string {
  return t('engineers.detail.valueNone');
}

/** 経歴表の 1 行（`docs/04` §S-006 セクション 8。4 列 + 入力元）。 */
export type EngineerDetailCareerRow = {
  /** `data-testid` と React の `key`。 */
  readonly id: string;
  /** `2024-04〜継続中` / `2021-01〜2024-03`。 */
  readonly period: string;
  readonly role: string;
  readonly description: string;
  readonly technologies: string;
  readonly source: string;
};

/**
 * 従事期間の表示。🔴 終了年月が `null` の行は `—` ではなく「継続中」（`docs/04` §10.3 の `null` 規約。
 *    未設定の `—` と語を分けるのは、「未入力」と「継続中」を画面で取り違えないため）。
 */
export function formatCareerPeriod(periodFrom: string, periodTo: string | null): string {
  return `${periodFrom}〜${periodTo ?? t('engineers.careers.ongoing')}`;
}

/**
 * 🔴 **並びは応答の配列順そのもの**（サーバ側で `period_from DESC → created_at ASC → id ASC` に確定済み。
 *    `F-008 AC-5`）。ここでソートし直さない —— `S-023` の凍結側と並べたときに「行が入れ替わったのか、
 *    内容が変わったのか」が判別できなくなる（`docs/04` §S-006 セクション 8「列ヘッダに並び替えを付けない」）。
 */
export function engineerDetailCareerRows(
  careers: readonly CareerRowView[],
): readonly EngineerDetailCareerRow[] {
  return careers.map((row) => ({
    id: row.id,
    period: formatCareerPeriod(row.periodFrom, row.periodTo),
    role: row.role,
    description: row.description,
    technologies: row.technologies === '' ? none() : row.technologies,
    source: t(ENGINEER_CAREER_SOURCE_MESSAGE_KEYS[row.source]),
  }));
}

/**
 * 単価レンジ（月額・円）— **人材（`S-005` / `S-006`）の語彙で束ねたもの**。
 * 🔴 書式そのものは `lib/format/number.ts` にあり、ここが渡すのは語だけである。
 *    案件（`S-011`）は同じ書式を**別の語**（`projects.*`）で使う（`docs/04` の画面別文言の原則）。
 */
export function formatUnitPriceRange(min: number | null, max: number | null): string {
  return formatRange(min, max, {
    unit: t('engineers.unitPrice.unit'),
    orMore: t('engineers.detail.unitPrice.orMore'),
    orLess: t('engineers.detail.unitPrice.orLess'),
    none: none(),
  });
}

/**
 * ✅ 2026-12-02（宮田の指示）: 人材の単価は**レンジではなく 1 つの値**（`650,000 円`）。
 * 入力は 1 欄で、保存時に下限・上限の両方へ同じ値を入れる（検索の重なり判定と匿名候補の丸めは
 * そのまま働く）。既存のレンジの行は上限（無ければ下限）を出す。
 */
export function formatUnitPrice(min: number | null, max: number | null): string {
  const value = max ?? min;
  return value === null ? none() : `${formatThousands(value)} ${t('engineers.unitPrice.unit')}`;
}

/** 経験年数（`Decimal(4,1)`。`8` → `8 年` / `2.5` → `2.5 年`）。 */
export function formatYears(years: number): string {
  // ✅ 2026-12-02: 1 年単位・端数切り捨て（端数の残る既存行も編集画面と同じ値で見せる）。
  return `${floorExperienceYears(years)} ${t('engineers.detail.years.unit')}`;
}

function skillLevelLabel(level: number | null): string {
  if (level === null) return t('engineers.skills.level.unset');
  // 🔴 値集合の外の値（1..5 以外。DB を直接更新された場合など）で画面を落とさない。
  //    `Record<EngineerSkillLevel, …>` の索引は型上 `undefined` にならないため、
  //    実行時の欠落を扱えるようにここだけ広い索引型で読む。
  const keys: Readonly<Record<number, MessageKey | undefined>> = ENGINEER_SKILL_LEVEL_MESSAGE_KEYS;
  const key = keys[level];
  return key === undefined ? none() : t(key);
}

export function engineerDetailSkillRows(
  skills: readonly EngineerSkillView[],
): readonly EngineerDetailSkillRow[] {
  return skills.map((skill) => ({
    skillId: skill.skillId,
    name: skill.name,
    years: formatYears(skill.yearsOfExperience),
    level: skillLevelLabel(skill.level),
  }));
}

/** ✅ 2026-12-03: 辞書に無いスキルの行（名前と経験年数。レベルは持たない）。 */
export function engineerDetailFreeSkillRows(
  skills: readonly { readonly label: string; readonly yearsOfExperience: number }[],
): readonly { readonly label: string; readonly years: string }[] {
  return skills.map((skill) => ({ label: skill.label, years: formatYears(skill.yearsOfExperience) }));
}

/**
 * 🔴 **帯（`PageHeader`）の primary**（SP-22 段④。人間のワイヤーフレーム
 *    「SES Hub人材プロフィール画面.png」の見出し右の `[編集]`）。
 *
 * 🔴 **`canEdit` が偽なら `null` を返す** —— 押しても戻されるだけの導線を描かない
 *    （`docs/04` §S-007 権限差分「`VIEWER` は到達できない」）。⚠️ 拒否の本体は `#16` の
 *    `requireNotViewer` と `S-007` の `redirect` である。
 * 🔴 **`この人で提案を作る` を primary にしていない** —— `docs/04` §S-006 はそれを primary と
 *    するが、`/proposals/new` は `projectId` と `engineerId` の**両方**を必須に取る
 *    （`newProposalQuerySchema`）。エンジニアだけを決めて案件を選ぶ画面は存在しないため、
 *    **押すと 404 になる導線**を置かない（完了報告で上流へ申し送る）。
 * 🔴 **判定をここ（`lib/**`）に置くのは、`page.tsx` がユニットテストの対象外だからである**
 *    （`projectListPrimaryAction` / `engineerListPrimaryAction` と同じ理由・同じ形）。
 * 🔴 `kind` は **`ACTION`**（編集系）。`PageHeading` 側でも `canAct` で落ちる二重の壁になる。
 */
export function engineerDetailPrimaryAction(
  canEdit: boolean,
  engineerId: string,
): PagePrimaryAction | null {
  return canEdit
    ? { labelKey: 'engineers.detail.edit', href: `/engineers/${engineerId}/edit`, kind: 'ACTION' }
    : null;
}

/**
 * `docs/04` §S-006 セクション 1 の「折りたたみの外に置く値」（`CLAUDE.md` §13.3。
 * 移動中に見る値であり、モバイルでも必ず見える位置に置く）。
 */
export function engineerHeadlineRows(view: EngineerDetailView): readonly EngineerDetailRow[] {
  return [
    {
      key: 'availability',
      label: t('engineers.availability.label'),
      value: t(ENGINEER_AVAILABILITY_MESSAGE_KEYS[view.availability]),
    },
    {
      key: 'availableFrom',
      label: t('engineers.availableFrom.label'),
      value: view.availableFrom ?? none(),
    },
    {
      key: 'unitPrice',
      label: t('engineers.unitPrice.label'),
      value: formatUnitPrice(view.unitPriceMin, view.unitPriceMax),
    },
  ];
}

/**
 * `docs/04` §S-006 セクション 2「基本情報」の定義リスト。
 *
 * 🔴 **`BR-52` の範囲のみ**（`F-008 AC-1`）。本籍・家族構成・健康情報・信条にあたる行を持たない。
 * 🔴 **連絡先を出さない** —— `EngineerDetailView` がそもそも持たない（`service.ts` の注記）。
 * ⚠️ `docs/04` §S-006 の定義リストにある「経験年数（1 件の集約値）」は**出していない**。
 *    `docs/05` §3.4 に集約列が無く、集約の定義（最大値か、代表スキルか、実務年数か）も
 *    決まっていないためである。スキル別の経験年数はスキル表に出しているので、判断材料は
 *    隠れていない。集約値の定義は `F-009` の `yearsMin`（SP-06 T-06-04）と同時に決める。
 *
 * @param ownershipLabel 🔴 **行の値ではなく認証コンテキストから作った表示**（`F-008 AC-2`）。
 *   RLS の C3 により両者は必ず一致するが、「所属を決めるのは ctx」という規律に画面を合わせる。
 */
export function engineerBasicRows(
  view: EngineerDetailView,
  ownershipLabel: string,
): readonly EngineerDetailRow[] {
  return [
    {
      key: 'ownership',
      label: t('engineers.ownership.label'),
      // ✅ 2026-12-02: 自社人材は「自社プロパー」「自社フリーランス」で出す（取引先側の表示は ctx 由来のまま）。
      value: view.ownership === 'HOST' && view.employmentType ? engineerOwnershipDisplay('HOST', view.employmentType, view.affiliationKind) : ownershipLabel,
    },
    ...engineerHeadlineRows(view),
    {
      key: 'prefecture',
      label: t('engineers.prefecture.label'),
      value: view.prefecture === null ? none() : t(PREFECTURE_MESSAGE_KEYS[view.prefecture]),
    },
    {
      key: 'residencePrefecture',
      label: t('engineers.list.column.residence'),
      value: view.residencePrefecture ? t(PREFECTURE_MESSAGE_KEYS[view.residencePrefecture]) : none(),
    },
    // ✅ 2026-12-03: 最寄り駅（自社人材だけが持つ。取引先の人材は常に未設定）。
    {
      key: 'nearestStation',
      label: t('engineers.nearestStation.label'),
      value: view.nearestStation ? view.nearestStation : none(),
    },
    {
      key: 'remoteMode',
      label: t('engineers.workStyle.label'),
      value: engineerWorkStyleLabel(view.remoteMode, view.officeDaysPerWeek) ?? none(),
    },
    {
      key: 'preferenceNote',
      label: t('engineers.preferenceNote.label'),
      value: view.preferenceNote === null || view.preferenceNote === '' ? none() : view.preferenceNote,
    },
    // ✅ 2026-12-02: 経歴サマリ・公開メモ・内部メモ（宮田の指示）。改行は画面が保つ（`whitespace-pre-wrap`）。
    { key: 'careerSummary', label: t('engineers.careerSummary.label'), value: view.careerSummary ? view.careerSummary : none() },
    // ✅ 2026-12-02: イニシャル・性別（コピペ用サマリの【氏名】に載る値）。
    { key: 'initials', label: t('engineers.initials.label'), value: view.initials ? view.initials : none() },
    { key: 'gender', label: t('engineers.gender.label'), value: view.gender ? t(ENGINEER_GENDER_MESSAGE_KEYS[view.gender]) : none() },
    { key: 'publicMemo', label: t('engineers.publicMemo.label'), value: view.publicMemo ? view.publicMemo : none() },
    { key: 'internalMemo', label: t('engineers.internalMemo.label'), value: view.internalMemo ? view.internalMemo : none() },
  ];
}
