// apps/web/lib/ai-intake/engineer-intake.ts
// ✅ 2026-12-03（宮田の指示「貼り付け文から全項目を埋める」「コピペ → 確認ページで微修正 → 登録」）:
//    人材紹介文・スキルシートの文字から、人材登録の入力欄を埋める下書きを作る。
//
// 🔴 **ブラウザの中だけで動く規則の読み取りである。** 氏名・年齢・連絡先・単価を外へ送らない
//    （`CLAUDE.md` §3.2）。AI に渡すのは、ここで辞書と照合した技術名だけ（`facts.ts` の `intakeSkillsForAi`）。
// 🔴 **推測で値を作らない。** 読めなかった項目は空のまま返し、確認画面の「要確認」に回す。
//    - 年齢は生年月日に変換しない（日付を作らない）。参考として `ageText` に残すだけ。
//    - 単価・日付が曖昧なら入れない（`draft.ts` と同じ方針）。
// 🔴 純関数（現在日は呼び出し側が渡す）。I/O を持たない。
import { PREFECTURE_CODES, type PrefectureCode } from '@ses/domain';
import { t } from '@ses/i18n';
import { PREFECTURE_MESSAGE_KEYS } from '../format/prefectures';
import { intakeSkillsForAi } from './facts';

/** 確認画面で「AI が入れた」印を付ける単位（フォームの値の名前と同じ）。 */
export const ENGINEER_INTAKE_FIELDS = [
  'displayName',
  'initials',
  'gender',
  'employmentType',
  'residencePrefecture',
  'nearestStation',
  'availableFrom',
  'availability',
  'unitPrice',
  'remoteMode',
  'officeDaysPerWeek',
  'preferenceNote',
  'publicMemo',
  'careerSummary',
  'contactEmail',
  'contactPhone',
  'skills',
] as const;

export type EngineerIntakeField = (typeof ENGINEER_INTAKE_FIELDS)[number];

export type EngineerIntakeValues = Partial<Record<Exclude<EngineerIntakeField, 'skills'>, string>>;

export type EngineerIntake = {
  readonly values: EngineerIntakeValues;
  /** 辞書と一致した技術名（辞書の表記）。AI の確認に回す候補。 */
  readonly skillNames: readonly string[];
  /** 技術名（NFKC・小文字）→ 経験年数（1 年単位・切り捨て）。 */
  readonly skillYears: Readonly<Record<string, number>>;
  /** 参考表示だけ（「29歳」）。🔴 生年月日に変換しない。 */
  readonly ageText: string | null;
};

/** DB の CHECK・API の検証と同じ式（`lib/engineers/schemas.ts`。テストで一致を固定する）。 */
export const INTAKE_INITIALS_PATTERN = /^[A-Z](?:(?:\. ?| )[A-Z]){0,3}\.?$/;

const LABELS = {
  name: ['氏名', '名前', '要員名', '氏名(イニシャル)', 'イニシャル', '名前(イニシャル)', '要員'],
  gender: ['性別'],
  age: ['年齢'],
  residence: ['在住', '住所', '居住地', '現住所', '在住地'],
  station: ['最寄り駅', '最寄駅', '最寄り', '最寄'],
  available: ['稼働', '稼働可能日', '稼働開始', '稼働開始日', '稼働時期', '稼働可能時期', '参画可能日', '参画時期', '開始可能日', '入場可能日', '稼働日'],
  price: ['単金', '単価', '希望単価', '希望金額', '金額'],
  workStyle: ['勤務形態', '希望勤務形態', 'リモート', '働き方', '勤務', 'リモート可否'],
  affiliation: ['所属', '雇用形態', '契約形態'],
  parallel: ['並行', '並行状況', '稼働状況'],
  notes: ['備考', '補足', 'その他'],
  careerSummary: ['経歴サマリ', '経歴概要', '経歴要約', '自己PR', '強み', 'アピールポイント', '強み・アピールポイント', 'PR'],
  preference: ['補足情報', '補足', '希望条件', '希望'],
  email: ['メール', 'メールアドレス', 'Email', 'E-mail', 'mail'],
  phone: ['電話', '電話番号', '携帯', 'TEL', '連絡先'],
} as const;

const ALL_LABELS: readonly string[] = Object.values(LABELS).flat();

function normalize(text: string): string {
  return text.normalize('NFKC');
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 「【氏名】」「[氏名]」「■氏名」「＜氏名＞」「氏名:」の見出しを外した残りを返す（見出しで無ければ null）。 */
function stripHeading(line: string, labels: readonly string[]): string | null {
  const alternatives = labels.map(escapeRegExp).join('|');
  const pattern = new RegExp(
    `^\\s*(?:[【\\[<〈《■◆●・]\\s*(?:${alternatives})\\s*[】\\]>〉》]?\\s*:?|(?:${alternatives})\\s*:)\\s*(.*)$`,
    'iu',
  );
  const match = pattern.exec(line);
  return match ? (match[1] ?? '').trim() : null;
}

/** 行が別の見出しで始まるか（複数行の値の終わりを決める）。 */
function isHeadingLine(line: string): boolean {
  if (/^\s*[【\[<〈《■◆]/u.test(line)) return true;
  return stripHeading(line, ALL_LABELS) !== null || /^[^:\t]{1,20}:\s*\S/u.test(line) && !/^[・\-•*]/u.test(line);
}

/**
 * 見出しの付いた値を探す。
 * ① `【見出し】値` / `見出し: 値`（値が空なら次の行から）
 * ② 表（タブ区切り）で、見出しのセルの次のセル
 */
function labeledValue(lines: readonly string[], labels: readonly string[], multiline = false): string | undefined {
  const labelSet = new Set(labels.map((label) => label.toLowerCase()));
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const cells = line.split('\t').map((cell) => cell.trim());
    if (cells.length > 1) {
      for (let cell = 0; cell < cells.length - 1; cell += 1) {
        const head = (cells[cell] ?? '').replace(/[:：]$/u, '').replace(/^[【\[■]|[】\]]$/gu, '').trim().toLowerCase();
        if (labelSet.has(head) && (cells[cell + 1] ?? '') !== '') return cells[cell + 1];
      }
    }
    const rest = stripHeading(cells[0] ?? line, labels);
    if (rest === null) continue;
    const values = rest === '' ? [] : [cells.length > 1 ? [rest, ...cells.slice(1)].join(' ') : rest];
    for (let next = index + 1; next < lines.length && (multiline || values.length === 0); next += 1) {
      const following = (lines[next] ?? '').trim();
      if (following === '' && values.length > 0) break;
      if (following === '') continue;
      if (isHeadingLine(following)) break;
      values.push(following.replace(/\t/g, ' '));
    }
    if (values.length > 0) return values.join('\n').slice(0, 2000);
  }
  return undefined;
}

function bulletless(text: string): string {
  return text
    .split('\n')
    .map((line) => line.trim().replace(/^[・\-•*●◆■]\s*/u, ''))
    .filter((line) => line !== '')
    .join('\n');
}

function genderOf(text: string): string | undefined {
  if (/女性|女/u.test(text)) return 'FEMALE';
  if (/男性|男/u.test(text)) return 'MALE';
  if (/その他/u.test(text)) return 'OTHER';
  return undefined;
}

/** 「Y.Y(29歳/男性)」「山田 太郎」「T.Y 29歳 男性」→ イニシャル / 氏名 / 年齢 / 性別。 */
function parseName(raw: string): { initials?: string; displayName?: string; age?: string; gender?: string } {
  const age = /(\d{1,2})\s*(?:歳|才)/u.exec(raw)?.[1];
  const gender = genderOf(raw.replace(/[^男女性その他]/gu, ' '));
  const core = raw
    .replace(/[(（][^)）]*[)）]/gu, ' ')
    .replace(/\d{1,2}\s*(?:歳|才)/gu, ' ')
    .replace(/男性|女性|[/／]|男|女/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const result: { initials?: string; displayName?: string; age?: string; gender?: string } = {};
  if (age !== undefined) result.age = age;
  if (gender !== undefined) result.gender = gender;
  if (core === '') return result;
  const upper = core.toUpperCase();
  if (INTAKE_INITIALS_PATTERN.test(upper)) result.initials = upper;
  else if (/^[A-Z]{2}$/.test(upper)) result.initials = `${upper[0]}.${upper[1]}`;
  else if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(core) && core.length <= 40) result.displayName = core;
  return result;
}

/** 最寄り駅の表記（50 文字まで）。 */
export function stationOf(stationValue: string | undefined, residenceValue: string | undefined): string | undefined {
  const inResidence = residenceValue === undefined ? undefined : /最寄り?駅?\s*[:：]?\s*([^）)、,，]+)/u.exec(residenceValue)?.[1];
  const raw = (stationValue ?? inResidence)?.trim();
  if (raw === undefined || raw === '') return undefined;
  return raw.slice(0, 50);
}

function prefectureOf(text: string): PrefectureCode | undefined {
  const names = PREFECTURE_CODES.map((code) => ({ code, full: t(PREFECTURE_MESSAGE_KEYS[code]) }));
  for (const { code, full } of names) if (text.includes(full)) return code;
  const short = names
    .map(({ code, full }) => ({ code, name: full === '北海道' ? full : full.replace(/[都府県]$/u, '') }))
    .sort((a, b) => b.name.length - a.name.length);
  for (const { code, name } of short) if (text.includes(name)) return code;
  return undefined;
}

function isoDate(year: number, month: number, day: number): string | undefined {
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined;
  const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const parsed = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === iso ? iso : undefined;
}

/** 「即日」「2027年1月～」「2027/1/15」「1月上旬」→ `YYYY-MM-DD`。年が無い月は今日以降で最も近い年。 */
export function availableFromOf(text: string, today: string): string | undefined {
  if (/即日|即時|即稼働|すぐ|今すぐ|随時/u.test(text)) return today;
  const full = /(\d{4})\s*[年/.-]\s*(\d{1,2})\s*(?:[月/.-]\s*(\d{1,2})\s*日?)?/u.exec(text);
  if (full) return isoDate(Number(full[1]), Number(full[2]), full[3] === undefined ? 1 : Number(full[3]));
  const monthOnly = /(\d{1,2})\s*月\s*(?:(\d{1,2})\s*日|上旬|中旬|下旬|頭|初旬|から|~|〜|～)?/u.exec(text);
  if (monthOnly) {
    const [year, month] = today.split('-').map(Number) as [number, number];
    const target = Number(monthOnly[1]);
    return isoDate(target < month ? year + 1 : year, target, monthOnly[2] === undefined ? 1 : Number(monthOnly[2]));
  }
  return undefined;
}

/** 「80万円」「75〜80万」「800,000円」「80」→ 円（範囲は上限）。曖昧なら undefined。 */
export function unitPriceOf(text: string): string | undefined {
  const parts = [...text.replace(/,/g, '').matchAll(/(\d+(?:\.\d+)?)\s*(万円|万|円)?/gu)].slice(0, 2);
  if (parts.length === 0) return undefined;
  const sharedMan = parts.length === 2 && /万/.test(parts[1]?.[2] ?? '') && (parts[0]?.[2] ?? '') === '';
  const values = parts.map((part, index) => {
    const value = Number(part[1]);
    const unit = part[2] ?? '';
    if (/万/.test(unit) || (index === 0 && sharedMan)) return Math.round(value * 10_000);
    if (unit === '円') return Math.round(value);
    // 単位の無い数: 300 以下なら万円、1 万以上なら円、それ以外は曖昧。
    if (value > 0 && value <= 300) return Math.round(value * 10_000);
    if (value >= 10_000) return Math.round(value);
    return NaN;
  });
  const top = Math.max(...values);
  return Number.isSafeInteger(top) && top > 0 && top <= 100_000_000 && values.every(Number.isFinite) ? String(top) : undefined;
}

function workStyleOf(text: string): { remoteMode?: string; officeDaysPerWeek?: string } {
  if (/フルリモート|完全リモート|フルリモ|リモートのみ/u.test(text)) return { remoteMode: 'FULL_REMOTE' };
  const office = /週\s*(\d)\s*(?:回|日)?\s*(?:まで|程度|以内)?\s*(?:の)?\s*出社/u.exec(text);
  if (office) return { remoteMode: 'PARTIAL_REMOTE', officeDaysPerWeek: office[1] };
  const remote = /週\s*(\d)\s*(?:回|日)?\s*(?:程度)?\s*リモート/u.exec(text);
  if (remote && Number(remote[1]) >= 1 && Number(remote[1]) <= 4) return { remoteMode: 'PARTIAL_REMOTE', officeDaysPerWeek: String(5 - Number(remote[1])) };
  if (/一部リモート|リモート併用|ハイブリッド|リモート希望|リモート可/u.test(text)) return { remoteMode: 'PARTIAL_REMOTE' };
  if (/常駐|出社可|フル出社|オンサイト|現場/u.test(text)) return { remoteMode: 'ONSITE_ONLY' };
  return {};
}

function availabilityOf(text: string): string | undefined {
  const labels = [
    ['STANDBY_SCHEDULED', 'engineers.availability.STANDBY_SCHEDULED'],
    ['STANDBY', 'engineers.availability.STANDBY'],
    ['WORKING', 'engineers.availability.WORKING'],
    ['INACTIVE', 'engineers.availability.INACTIVE'],
  ] as const;
  for (const [value, key] of labels) if (text.includes(t(key))) return value;
  return undefined;
}

/** 技術名の直後（同じ行）の「5年」「(3年)」「18ヶ月」を経験年数（切り捨て）にする。 */
function skillYearsOf(lines: readonly string[], skillNames: readonly string[]): Record<string, number> {
  const result: Record<string, number> = {};
  for (const name of skillNames) {
    const key = normalize(name).trim().toLowerCase();
    const pattern = new RegExp(
      `(?<![a-z0-9+#])${escapeRegExp(key)}(?![a-z0-9+#])[\\s\\t(（:：\\-|/]*?(\\d+(?:\\.\\d+)?)\\s*(年|ヶ月|か月|カ月|ケ月|y)`,
      'iu',
    );
    for (const line of lines) {
      const match = pattern.exec(line.toLowerCase());
      if (!match) continue;
      const amount = Number(match[1]);
      const years = /年|y/i.test(match[2] ?? '') ? amount : amount / 12;
      if (Number.isFinite(years) && years >= 0 && years <= 60) result[key] = Math.floor(years);
      break;
    }
  }
  return result;
}

const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/u;
const PHONE_PATTERN = /(?<!\d)(0\d{1,4}-\d{1,4}-\d{3,4}|0[789]0\d{8}|0\d{9})(?!\d)/u;

/**
 * @param today JST の `YYYY-MM-DD`（「即日」「1月」の解決に使う）
 * @param skillDictionary 技術名の辞書（表記）
 */
export function engineerIntakeFromText(text: string, today: string, skillDictionary: readonly string[]): EngineerIntake {
  const normalized = normalize(text).replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  const values: Record<string, string> = {};
  let ageText: string | null = null;

  const nameValue = labeledValue(lines, LABELS.name);
  if (nameValue !== undefined) {
    const name = parseName(nameValue.split('\n')[0] ?? '');
    if (name.initials) values.initials = name.initials;
    if (name.displayName) values.displayName = name.displayName;
    if (name.gender) values.gender = name.gender;
    if (name.age) ageText = `${name.age}歳`;
  }
  const genderValue = labeledValue(lines, LABELS.gender);
  if (values.gender === undefined && genderValue !== undefined) {
    const gender = genderOf(genderValue);
    if (gender) values.gender = gender;
  }
  const ageValue = labeledValue(lines, LABELS.age);
  if (ageText === null && ageValue !== undefined) {
    const age = /(\d{1,2})/.exec(ageValue)?.[1];
    if (age) ageText = `${age}歳`;
  }
  const affiliation = labeledValue(lines, LABELS.affiliation);
  if (affiliation !== undefined) {
    if (/フリーランス|個人事業/u.test(affiliation)) values.employmentType = 'FREELANCE';
    else if (/プロパー|正社員|社員|弊社/u.test(affiliation)) values.employmentType = 'PROPER';
  }
  const residence = labeledValue(lines, LABELS.residence);
  if (residence !== undefined) {
    const code = prefectureOf(residence);
    if (code) values.residencePrefecture = code;
  }
  // ✅ 2026-12-03: 最寄り駅（見出しの行、または在住の行の「（最寄: 渋谷駅）」）。原文の表記のまま入れる。
  const station = stationOf(labeledValue(lines, LABELS.station), residence);
  if (station) {
    values.nearestStation = station;
    // 在住の見出しが無く、最寄り駅に都道府県が書いてあれば在住地にする（例: 「横浜駅（神奈川県）」）。
    const code = values.residencePrefecture === undefined ? prefectureOf(station) : undefined;
    if (code) values.residencePrefecture = code;
  }
  const available = labeledValue(lines, LABELS.available);
  if (available !== undefined) {
    const date = availableFromOf(available, today);
    if (date) values.availableFrom = date;
  }
  const parallel = labeledValue(lines, LABELS.parallel);
  if (parallel !== undefined) {
    const availability = availabilityOf(parallel);
    if (availability) values.availability = availability;
  }
  const price = labeledValue(lines, LABELS.price);
  if (price !== undefined) {
    const yen = unitPriceOf(price);
    if (yen) values.unitPrice = yen;
  }
  const workStyle = labeledValue(lines, LABELS.workStyle);
  if (workStyle !== undefined) Object.assign(values, workStyleOf(workStyle));
  const notes = labeledValue(lines, LABELS.notes, true);
  if (notes !== undefined && bulletless(notes) !== '') values.publicMemo = bulletless(notes).slice(0, 2000);
  const summary = labeledValue(lines, LABELS.careerSummary, true);
  if (summary !== undefined && bulletless(summary) !== '') values.careerSummary = bulletless(summary).slice(0, 2000);
  const preference = labeledValue(lines, LABELS.preference, true);
  if (preference !== undefined && preference.trim() !== '') values.preferenceNote = preference.trim().slice(0, 1000);
  const email = EMAIL_PATTERN.exec(normalized)?.[0];
  if (email) values.contactEmail = email;
  const phone = PHONE_PATTERN.exec(normalized)?.[0];
  if (phone) values.contactPhone = phone;

  const skillNames = intakeSkillsForAi(normalized, skillDictionary);
  return { values, skillNames, skillYears: skillYearsOf(lines, skillNames), ageText };
}

/** JST の今日（`YYYY-MM-DD`）。 */
export function jstToday(now: Date = new Date()): string {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
