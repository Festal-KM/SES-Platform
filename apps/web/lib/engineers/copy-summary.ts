// 人材サマリの「コピペ用サマリ」（LINE やメールに貼る人材紹介文）。
//
// ✅ 2026-12-02（宮田の指示）: SES の人材紹介文の形にした（1 行 1 項目の【見出し】値。複数行の値は見出しの次の行から）。
//    順序: 氏名（イニシャル(年齢/性別)）/ 所属 / 在住 / 稼働 / 単金 / 勤務形態 / スキル / 並行 / 備考（公開メモ）/ 経歴サマリ。
//
// 🔴 **社外へ貼られる文面なので、個人情報と商流を載せない**（`CLAUDE.md` §3.3 の PII 層・商流層と同じ線）:
//    入力の型（`EngineerCopySource`）が氏名・連絡先・現所属会社名・内部メモ・更新日を**持たない**。
//    【氏名】はイニシャルの欄だけから組む（🔴 氏名 `displayName` から作らない）。生年月日は年齢の算出だけに使い、
//    日付そのものは出さない。
//    所属は自社人材の雇用区分（弊社プロパー / 弊社フリーランス）だけを出し、取引先の人材では出さない。
//    ✅ 2026-12-04（暫定: Issue #254）: 所属が BP の人材は【所属】の行ごと出さない（BP であること自体が商流の情報であり、
//    所属企業名・商流・本人希望単価は型にも持たせない）。
// 🔴 **一覧の取得値だけで組む**（エンジニア詳細を読まない = 閲覧の監査を増やさない）。
// 🔴 スキルシートは提案（ゲート経由）で送る。この文面をその代わりにしない。
import { floorExperienceYears } from '@ses/domain';
import { t, type MessageKey } from '@ses/i18n';
import { PREFECTURE_MESSAGE_KEYS } from '../format/prefectures';
import { ENGINEER_AVAILABILITY_MESSAGE_KEYS, ENGINEER_GENDER_MESSAGE_KEYS, engineerWorkStyleLabel } from './labels';
import type { EngineerPanelView, OwnEngineerView } from './list';

/** 文面が参照しない項目（`EngineerCopySource` に持たせない。テストで固定する）。 */
export const ENGINEER_COPY_SUMMARY_EXCLUDED_FIELDS = [
  'displayName',
  'internalMemo',
  'contactEmail',
  'contactPhone',
  'affiliationLabel',
  'commercialTier',
  'desiredUnitPrice',
  'updatedOn',
] as const;

/** 文面の材料。🔴 ここに無い値は文面に出ようがない。 */
export type EngineerCopySource = {
  readonly ownership: OwnEngineerView['ownership'];
  readonly employmentType: NonNullable<OwnEngineerView['employmentType']> | null;
  /** ✅ 2026-12-04: 【所属】を出すかの判定だけに使う（BP なら行ごと出さない）。 */
  readonly affiliationKind: EngineerPanelView['affiliationKind'];
  readonly residencePrefecture: NonNullable<OwnEngineerView['residencePrefecture']> | null;
  readonly availability: OwnEngineerView['availability'];
  readonly availableFrom: string | null;
  readonly unitPriceMin: number | null;
  readonly unitPriceMax: number | null;
  readonly remoteMode: OwnEngineerView['remoteMode'];
  readonly officeDaysPerWeek: number | null;
  readonly skillYears: EngineerPanelView['skillYears'];
  readonly publicMemo: string | null;
  readonly careerSummary: string | null;
  readonly initials: string | null;
  readonly gender: EngineerPanelView['gender'];
  /** 🔴 年齢の算出だけに使う（日付を文面に出さない）。 */
  readonly birthDate: string | null;
};

export function engineerCopySource(view: OwnEngineerView, panel: EngineerPanelView): EngineerCopySource {
  return {
    ownership: view.ownership,
    employmentType: view.employmentType ?? null,
    affiliationKind: panel.affiliationKind,
    residencePrefecture: view.residencePrefecture ?? null,
    availability: view.availability,
    availableFrom: view.availableFrom,
    unitPriceMin: view.unitPriceMin,
    unitPriceMax: view.unitPriceMax,
    remoteMode: view.remoteMode,
    officeDaysPerWeek: view.officeDaysPerWeek ?? null,
    skillYears: panel.skillYears,
    publicMemo: panel.publicMemo,
    careerSummary: panel.careerSummary,
    initials: panel.initials,
    gender: panel.gender,
    birthDate: panel.birthDate,
  };
}

const EMPLOYMENT_KEYS: Readonly<Record<NonNullable<EngineerCopySource['employmentType']>, MessageKey>> = {
  PROPER: 'engineers.copy.employment.PROPER',
  FREELANCE: 'engineers.copy.employment.FREELANCE',
};

function label(text: string): string {
  return `${t('projects.list.panel.copy.labelOpen')}${text}${t('projects.list.panel.copy.labelClose')}`;
}

/** 1 行の値は見出しと同じ行、複数行の値は見出しの次の行から。 */
function section(key: MessageKey, value: string, block = false): string {
  if (value === '') return '';
  return `${label(t(key))}${block || value.includes('\n') ? '\n' : ''}${value}`;
}

/** 満年齢（`YYYY-MM-DD` 同士。誕生日の当日に 1 つ増える）。範囲外・不正な値は `null`。 */
export function fullYearsOld(birthDate: string, today: string): number | null {
  const birth = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  const now = /^(\d{4})-(\d{2})-(\d{2})$/.exec(today);
  if (birth === null || now === null) return null;
  const age = Number(now[1]) - Number(birth[1]) - (`${now[2]}-${now[3]}` < `${birth[2]}-${birth[3]}` ? 1 : 0);
  return age >= 0 && age <= 120 ? age : null;
}

/** 「Y.Y(29歳/男性)」。年齢・性別の無い側は省く。イニシャルが無ければ行ごと出さない。 */
function personText(source: EngineerCopySource, today: string): string {
  const initials = source.initials?.trim() ?? '';
  if (initials === '') return '';
  const age = source.birthDate === null ? null : fullYearsOld(source.birthDate, today);
  const parts = [
    age === null ? '' : t('engineers.copy.age').replace('{age}', String(age)),
    source.gender === null ? '' : t(ENGINEER_GENDER_MESSAGE_KEYS[source.gender]),
  ].filter(Boolean);
  return parts.length === 0
    ? initials
    : `${initials}${t('engineers.copy.personOpen')}${parts.join(t('engineers.copy.personSeparator'))}${t('engineers.copy.personClose')}`;
}

/** 「2027年1月～」/ 開始日が今日以前、または未設定で待機中なら「即日～」/ それ以外は出さない。 */
function availableFromText(source: EngineerCopySource, today: string): string {
  if (source.availableFrom === null) {
    return source.availability === 'STANDBY' ? t('engineers.copy.availableImmediately') : '';
  }
  if (source.availableFrom <= today) return t('engineers.copy.availableImmediately');
  const [year, month] = source.availableFrom.split('-');
  return t('engineers.copy.availableFromMonth').replace('{year}', String(Number(year))).replace('{month}', String(Number(month)));
}

/** 「81万円」/ 端数は 0.1 万円に丸め、末尾の `.0` は落とす。単価は上限（無ければ下限。`formatUnitPrice` と同じ）。 */
export function formatUnitPriceManYen(min: number | null, max: number | null): string {
  const value = max ?? min;
  if (value === null) return '';
  const amount = Math.round(value / 1000) / 10;
  return t('engineers.copy.unitPriceManYen').replace('{amount}', String(amount));
}

/** 空行を落とし、各行の頭に「・」を付ける（既に「・」「-」で始まる行はそのまま）。 */
function bulletLines(text: string | null): readonly string[] {
  if (text === null) return [];
  const bullet = t('projects.copy.bullet');
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .map((line) => (line.startsWith(bullet) || line.startsWith('-') ? line : `${bullet}${line}`));
}

/**
 * @param today 今日（JST の `YYYY-MM-DD`）。「即日～」と年齢の判定に使う（純粋関数に保つため呼び出し側が渡す）。
 */
export function engineerCopySummary(source: EngineerCopySource, today: string): string {
  const affiliation = source.ownership === 'HOST' && source.affiliationKind === 'OWN' && source.employmentType !== null
    ? t(EMPLOYMENT_KEYS[source.employmentType])
    : '';
  const residence = source.residencePrefecture === null ? '' : t(PREFECTURE_MESSAGE_KEYS[source.residencePrefecture]);
  const skills = source.skillYears
    .map((skill) => t('engineers.copy.skillYears').replace('{name}', skill.name).replace('{years}', String(floorExperienceYears(skill.years))))
    .join(t('engineers.copy.skillSeparator'));
  return [
    section('engineers.copy.name', personText(source, today)),
    section('engineers.copy.affiliation', affiliation),
    section('engineers.copy.residence', residence),
    section('engineers.copy.availableFromLabel', availableFromText(source, today)),
    section('engineers.copy.unitPriceLabel', formatUnitPriceManYen(source.unitPriceMin, source.unitPriceMax)),
    section('engineers.copy.workStyleLabel', engineerWorkStyleLabel(source.remoteMode, source.officeDaysPerWeek) ?? ''),
    section('engineers.copy.skills', skills, true),
    section('engineers.copy.availabilityLabel', t(ENGINEER_AVAILABILITY_MESSAGE_KEYS[source.availability])),
    section('engineers.copy.notes', bulletLines(source.publicMemo).join('\n'), true),
    section('engineers.copy.careerSummary', bulletLines(source.careerSummary).join('\n'), true),
  ].filter(Boolean).join('\n');
}
