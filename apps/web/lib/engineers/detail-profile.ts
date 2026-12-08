// apps/web/lib/engineers/detail-profile.ts
// ✅ 2026-12-04（宮田の指示「人材詳細ページの UI 改善」）: `S-006` の刷新（プロフィールヘッダー / 情報グリッド /
//    経歴のタイムライン / 右カラムのスキル分類・実務経験サマリ・スキルシート・メモ・活動履歴）の表示値の組み立て。
//
// 🔴 `detail.ts` と同じく **I/O を持たない純粋関数だけ**（`app/**` はユニットテストの対象外のため、表示の決まり方を
//    ここで固定する）。日本語の語は書かない（`packages/i18n` から引く）。
// 🔴 **登録されていない情報を作らない。** 得意領域・強み・担当工程・プロジェクト名・年齢・メモの日時や登録者・面談の
//    記録は DB に列が無いので、ここにも項目を持たない（推測で埋めない。人間の指示 §6-2 / §10）。
// 🔴 活動履歴は**この画面がすでに読んでいる値だけ**から組み立てる（提案履歴の行 / スキルシートの版 / 人材の登録・
//    更新日時）。監査ログを人材単位で読み出す経路は作らない（境界の判断が要る。案件詳細の変更履歴と同じ扱い）。
import { t, type MessageKey } from '@ses/i18n';
import type { ScanStatus } from '@ses/domain';
import { PREFECTURE_MESSAGE_KEYS } from '../format/prefectures';
import type { SkillSheetVersionView } from '../skill-sheets/service';
import type { CareerRowView } from './careers';
import { formatUnitPrice, formatYears } from './detail';
import type { EngineerFreeSkill } from './free-skills';
import {
  ENGINEER_AVAILABILITY_MESSAGE_KEYS,
  ENGINEER_CAREER_SOURCE_MESSAGE_KEYS,
  ENGINEER_GENDER_MESSAGE_KEYS,
  SKILL_CATEGORY_ORDER,
  engineerOwnershipDisplay,
  engineerWorkStyleLabel,
  skillCategoryLabel,
} from './labels';
import type { EngineerDetailView, EngineerSkillView } from './service';

/** 重要項目が未登録のときの語（「—」を縦に並べない。人間の指示 §10）。 */
export function unsetLabel(): string {
  return t('engineers.detail.unset');
}

// ----------------------------------------------------------------------------
// プロフィールヘッダー
// ----------------------------------------------------------------------------

/** ヘッダー中央の重要情報（ラベル小・値大）。 */
export type EngineerProfileFact = {
  readonly key: 'unitPrice' | 'availableFrom' | 'remoteMode';
  readonly label: string;
  readonly value: string;
  /** 未登録（「未設定」を控えめに描く）。 */
  readonly unset: boolean;
};

/** `YYYY-MM-DD` → `YYYY/MM/DD`。 */
function slashDate(isoDay: string): string {
  return isoDay.replaceAll('-', '/');
}

/**
 * ✅ 2026-12-04（改訂 52。宮田の指示「勤務地と希望勤務地はいらない」）: 単価 / 稼働可能時期 / 希望勤務形態の 3 つ。
 *    勤務地（`prefecture`）は画面に出さない（登録と同じく在住地から保存される値。候補検索・匿名候補が使う）。
 */
export function engineerProfileFacts(view: EngineerDetailView): readonly EngineerProfileFact[] {
  const unitPriceValue = view.unitPriceMax ?? view.unitPriceMin;
  const workStyle = engineerWorkStyleLabel(view.remoteMode, view.officeDaysPerWeek ?? null);
  return [
    {
      key: 'unitPrice',
      label: t('engineers.unitPrice.label'),
      // 🔴 円表記のまま（単価を確定させる面では万円に丸めない。`lib/format/number.ts` の注記）。
      value: unitPriceValue === null ? unsetLabel() : formatUnitPrice(view.unitPriceMin, view.unitPriceMax),
      unset: unitPriceValue === null,
    },
    {
      key: 'availableFrom',
      label: t('engineers.availableFrom.label'),
      value: view.availableFrom === null ? unsetLabel() : slashDate(view.availableFrom),
      unset: view.availableFrom === null,
    },
    {
      key: 'remoteMode',
      label: t('engineers.workStyle.label'),
      value: workStyle ?? unsetLabel(),
      unset: workStyle === null,
    },
  ];
}

/** 所属区分（自社プロパー / 自社フリーランス / BPプロパー / BPフリーランス / 取引先所属）。🔴 取引先側の表示は ctx 由来のラベル（`F-008 AC-2`）。 */
export function engineerOwnershipText(view: EngineerDetailView, ownershipLabel: string): string {
  return view.ownership === 'HOST' && view.employmentType
    ? engineerOwnershipDisplay('HOST', view.employmentType, view.affiliationKind)
    : ownershipLabel;
}

/** 氏名の下の補足（「Y.Y ・ 男性」）。登録が無い項目は出さない。何も無ければ `null`。 */
export function engineerProfileSubline(view: EngineerDetailView): string | null {
  const parts = [
    view.initials ? view.initials : null,
    view.gender ? t(ENGINEER_GENDER_MESSAGE_KEYS[view.gender]) : null,
  ].filter((part): part is string => part !== null);
  return parts.length === 0 ? null : parts.join(' ・ ');
}

// ----------------------------------------------------------------------------
// 基本情報（2 列の情報グリッド）
// ----------------------------------------------------------------------------

export type EngineerInfoRow = {
  /** `data-testid`（`engineer-detail-basic-${key}`）と React の `key`。 */
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly unset: boolean;
};

function row(key: string, label: string, value: string | null | undefined): EngineerInfoRow {
  return value ? { key, label, value, unset: false } : { key, label, value: unsetLabel(), unset: true };
}

/**
 * ✅ 2026-12-04（改訂 52）: セクションは登録画面（`S-007` 新規登録）と同じ切り方・同じ語にする
 *    （基本情報 / 稼働情報・営業条件 / 連絡先）。🔴 **登録できる項目は未登録でも行を残して「未設定」**
 *    （何を登録できるかが見えるように。宮田の指示「在住地と最寄駅の登録が必要」）。
 * 🔴 在住地・最寄り駅は自社の人材だけ（`canUseResidence`。`S-007` と同じ線）。
 */
export function engineerBasicRows(view: EngineerDetailView, canUseResidence: boolean): readonly EngineerInfoRow[] {
  return [
    row('displayName', t('engineers.displayName.label'), view.displayName),
    row('initials', t('engineers.initials.label'), view.initials),
    row('gender', t('engineers.gender.label'), view.gender ? t(ENGINEER_GENDER_MESSAGE_KEYS[view.gender]) : null),
    ...(canUseResidence
      ? [
          row('residencePrefecture', t('engineers.residence.label'), view.residencePrefecture ? t(PREFECTURE_MESSAGE_KEYS[view.residencePrefecture]) : null),
          row('nearestStation', t('engineers.nearestStation.label'), view.nearestStation),
        ]
      : []),
  ];
}

/** 稼働情報・営業条件。所属区分は ctx 由来のラベル（取引先の人材は「取引先（自社）」等。`F-008 AC-2`）。 */
export function engineerConditionRows(view: EngineerDetailView, ownershipText: string): readonly EngineerInfoRow[] {
  const unitPriceValue = view.unitPriceMax ?? view.unitPriceMin;
  const workStyle = engineerWorkStyleLabel(view.remoteMode, view.officeDaysPerWeek ?? null);
  return [
    row('availability', t('engineers.availability.label'), t(ENGINEER_AVAILABILITY_MESSAGE_KEYS[view.availability])),
    row('availableFrom', t('engineers.availableFrom.label'), view.availableFrom === null ? null : slashDate(view.availableFrom)),
    row('utilizationRate', t('engineers.intake.utilization'), view.utilizationRate == null ? null : `${String(view.utilizationRate)}%`),
    row('unitPrice', t('engineers.intake.unitPriceMonthly'), unitPriceValue === null ? null : formatUnitPrice(view.unitPriceMin, view.unitPriceMax)),
    { key: 'ownership', label: t('engineers.ownership.label'), value: ownershipText, unset: false },
    row('remoteMode', t('engineers.workStyle.label'), workStyle),
    row('preferenceNote', t('engineers.preferenceNote.label'), view.preferenceNote),
  ];
}

/** 連絡先（`S-007` と同じ 2 項目。読めるのは編集できるロールだけ = 呼び出し側が判断する）。 */
export function engineerContactRows(contact: { readonly email: string | null; readonly phone: string | null }): readonly EngineerInfoRow[] {
  return [
    row('contactEmail', t('engineers.contact.email.label'), contact.email),
    row('contactPhone', t('engineers.contact.phone.label'), contact.phone),
  ];
}

// ----------------------------------------------------------------------------
// 経歴（タイムライン）
// ----------------------------------------------------------------------------

/** `YYYY-MM` → 通算の月。形が違えば `null`。 */
function monthIndex(yearMonth: string): number | null {
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth);
  if (match === null) return null;
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return Number(match[1]) * 12 + (month - 1);
}

/**
 * 参画期間の長さ（開始月と終了月を両方含む。`2023-04`〜`2025-11` → 「2年8ヶ月」）。
 * 継続中（`periodTo = null`）は `currentMonth`（`YYYY-MM`。JST の今月を呼び出し側が渡す）まで数える。
 * 🔴 形が読めない・逆転している行は `null`（長さを推測で作らない）。
 */
export function formatCareerDuration(periodFrom: string, periodTo: string | null, currentMonth: string): string | null {
  const from = monthIndex(periodFrom);
  const to = monthIndex(periodTo ?? currentMonth);
  if (from === null || to === null || to < from) return null;
  const months = to - from + 1;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return t('engineers.detail.duration.months').replace('{months}', String(rest));
  if (rest === 0) return t('engineers.detail.duration.years').replace('{years}', String(years));
  return t('engineers.detail.duration.yearsMonths').replace('{years}', String(years)).replace('{months}', String(rest));
}

export type EngineerCareerTimelineItem = {
  readonly id: string;
  /** 「2023/04 〜 現在」。 */
  readonly period: string;
  readonly duration: string | null;
  readonly role: string;
  readonly description: string;
  /** 使用技術（自由入力を区切り文字で分けたタグ。空なら `[]`）。 */
  readonly technologies: readonly string[];
  readonly source: string;
};

/**
 * 使用技術の自由入力をタグに分ける（`,` `、` `／` `・` 改行、前後に空白のある ` / `）。重複は 1 つにする。
 * 🔴 空白を挟まない半角 `/` では分けない（`CI/CD` `PL/SQL` `C/C++` `TCP/IP` は 1 つの技術名。分けると登録に無い技術を作る）。
 */
export function splitTechnologies(technologies: string): readonly string[] {
  const seen = new Set<string>();
  for (const part of technologies.split(/[,，、／・\n]+|\s+\/\s*|\s*\/\s+/)) {
    const value = part.trim();
    if (value !== '') seen.add(value);
  }
  return [...seen];
}

/**
 * 🔴 **並びは応答の配列順そのもの**（新しい順。サーバ側で確定済み。`detail.ts` の `engineerDetailCareerRows` と同じ規律）。
 */
export function engineerCareerTimeline(
  careers: readonly CareerRowView[],
  currentMonth: string,
): readonly EngineerCareerTimelineItem[] {
  return careers.map((row) => ({
    id: row.id,
    period: `${row.periodFrom.replace('-', '/')} 〜 ${row.periodTo === null ? t('engineers.detail.timeline.present') : row.periodTo.replace('-', '/')}`,
    duration: formatCareerDuration(row.periodFrom, row.periodTo, currentMonth),
    role: row.role,
    description: row.description,
    technologies: splitTechnologies(row.technologies),
    source: t(ENGINEER_CAREER_SOURCE_MESSAGE_KEYS[row.source]),
  }));
}

// ----------------------------------------------------------------------------
// 基本情報タブ: スキル（分類 + 経験年数）
// ----------------------------------------------------------------------------

export type EngineerSkillGroup = {
  readonly key: string;
  readonly label: string;
  /** 群の中の並びは登録の並び。`years` は 1 年未満・未登録なら `null`（年数を作らない）。 */
  readonly items: readonly { readonly name: string; readonly years: string | null }[];
  /** 辞書に無いスキルの群（検索・マッチングには使われない）。 */
  readonly free: boolean;
};

/**
 * 辞書のカテゴリで分類する（並びは辞書のカテゴリ順 → 表に無いカテゴリ → 辞書外）。群の中は登録の並び。
 */
export function engineerSkillGroups(
  skills: readonly EngineerSkillView[],
  freeSkills: readonly EngineerFreeSkill[],
): readonly EngineerSkillGroup[] {
  const byCategory = new Map<string, { name: string; years: string | null }[]>();
  for (const skill of skills) {
    const category = skill.category ?? '';
    const list = byCategory.get(category) ?? [];
    list.push({ name: skill.name, years: skillYearsText(skill.yearsOfExperience) });
    byCategory.set(category, list);
  }
  const known = SKILL_CATEGORY_ORDER.filter((category) => byCategory.has(category));
  const unknown = [...byCategory.keys()].filter((category) => !SKILL_CATEGORY_ORDER.includes(category)).sort();
  const groups: EngineerSkillGroup[] = [...known, ...unknown].map((category) => ({
    key: category === '' ? 'uncategorized' : category,
    label: category === '' ? t('engineers.detail.skills.uncategorized') : skillCategoryLabel(category),
    items: byCategory.get(category) ?? [],
    free: false,
  }));
  if (freeSkills.length > 0) {
    groups.push({ key: 'free', label: t('engineers.detail.skills.freeGroup'), items: freeSkills.map((skill) => ({ name: skill.label, years: skillYearsText(skill.yearsOfExperience) })), free: true });
  }
  return groups;
}

/** 🔴 経験年数は 1 年単位・切り捨て。1 年未満は出さない（習熟度にしない）。 */
function skillYearsText(value: number | null | undefined): string | null {
  if (value === null || value === undefined || Math.floor(value) < 1) return null;
  return formatYears(value);
}

// ----------------------------------------------------------------------------
// 右カラム: スキルシート
// ----------------------------------------------------------------------------

/** 形式の短いラベル（ファイル種別。アイコンの代わりに文字で示す）。 */
const CONTENT_TYPE_LABELS: Readonly<Record<string, string>> = {
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'XLSX',
  'application/vnd.ms-excel': 'XLS',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
  'application/msword': 'DOC',
  'application/pdf': 'PDF',
  'image/png': 'PNG',
  'image/jpeg': 'JPG',
};

/** バイト数 → 「12 KB」「1.2 MB」。 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${String(Math.max(1, Math.round(bytes / 1024)))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export type EngineerSkillSheetItem = {
  readonly id: string;
  readonly format: string;
  readonly title: string;
  readonly size: string;
  readonly uploadedOn: string;
  readonly isLatest: boolean;
  readonly scanStatus: ScanStatus;
  readonly scanLabel: string;
};

const SCAN_STATUS_MESSAGE_KEYS: Readonly<Record<ScanStatus, MessageKey>> = {
  SCANNING: 'skillSheets.scanStatus.SCANNING',
  CLEAN: 'skillSheets.scanStatus.CLEAN',
  INFECTED: 'skillSheets.scanStatus.INFECTED',
  UNSCANNABLE: 'skillSheets.scanStatus.UNSCANNABLE',
  FAILED: 'skillSheets.scanStatus.FAILED',
};

/** カードに出す版の数（残りは `S-008` で見る）。 */
export const SKILL_SHEET_CARD_LIMIT = 3;

export function engineerSkillSheetItems(
  versions: readonly SkillSheetVersionView[],
  toJstDay: (iso: string) => string,
): readonly EngineerSkillSheetItem[] {
  return versions.slice(0, SKILL_SHEET_CARD_LIMIT).map((version) => ({
    id: version.id,
    format: CONTENT_TYPE_LABELS[version.contentType] ?? t('engineers.detail.files.formatOther'),
    title: t('engineers.detail.files.title').replace('{version}', String(version.version)),
    size: formatFileSize(version.byteSize),
    uploadedOn: slashDate(toJstDay(version.uploadedAt)),
    isLatest: version.isLatest,
    scanStatus: version.scanStatus,
    scanLabel: t(SCAN_STATUS_MESSAGE_KEYS[version.scanStatus]),
  }));
}
