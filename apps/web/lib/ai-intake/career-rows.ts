// apps/web/lib/ai-intake/career-rows.ts
// ✅ 2026-12-04（宮田の指示「スキルシートはアップロード時に『スキルシートの内容に基づいて、経歴をアップデートしますか？』
//    という案内をつけて。はいの場合、アップロードとともに経歴タブの内容をアップデートする」）:
//    スキルシートの文字（`file-text.ts` がブラウザの中で取り出したもの）から、経歴の行（期間・役割・業務内容・使用技術）を読む。
//
// 🔴 **ブラウザの中だけで動く規則の読み取りである。** 中身をサーバにも AI にも送らない（`CLAUDE.md` §3.2）。
//    `sheet-parser`（AI による構造化抽出。Phase 2）とは別物であり、保存される行は手入力と同じ `MANUAL` になる
//    （#16 の入力に `source` は無い）。
// 🔴 **推測で期間を作らない。** 「開始 〜 終了 / 現在」と区切り記号つきで書かれた期間だけを行の始まりとみなす
//    （生年月日などの単独の日付を経歴にしない）。終了が書かれていなければ「継続中」。
// 🔴 純関数（現在の年月は呼び出し側が渡す）。I/O を持たない。
import { intakeSkillsForAi } from './facts';

export type SheetCareerRow = {
  readonly periodFrom: string;
  /** 継続中は `null`。 */
  readonly periodTo: string | null;
  readonly role: string;
  readonly description: string;
  readonly technologies: string;
};

/** #16 の上限（`lib/engineers/schemas.ts` の `careerRowInputSchema`）と同じ。 */
const ROLE_MAX = 100;
const DESCRIPTION_MAX = 2000;
const TECHNOLOGIES_MAX = 500;
const ROWS_MAX = 100;

const DATE = String.raw`(\d{4})\s*[年/.\-]\s*(\d{1,2})(?!\d)\s*月?(?:\s*[/.\-]\s*\d{1,2}(?!\d)|\s*\d{1,2}\s*日)?`;
const SEPARATOR = String.raw`\s{0,6}(?:~|〜|～|－|−|–|—|-|ー|から|至)\s{0,6}`;
const ONGOING = String.raw`現在に至る|現在|現時点|至現在|継続中|稼働中|参画中|進行中`;
const PERIOD = new RegExp(`${DATE}${SEPARATOR}(?:${DATE}|(${ONGOING}))?`, 'gu');

/** 経歴の後ろに続く別の節（ここで行を打ち切る）。 */
const SECTION_END = /^(?:自己PR|自己ＰＲ|資格|保有資格|取得資格|備考|学歴|得意分野|得意技術|アピール|PR|特記事項)\s*[:：]?$/u;
/** 学歴の期間（技術の記載が無いときだけ除く）。 */
const EDUCATION = /卒業|入学|大学|高校|高等学校|専門学校|学部|学科|研究科/u;
/** 表の見出しの語（行の中身にしない）。 */
const HEADER_WORDS = new Set(['期間', '業務内容', '作業内容', '案件名', 'プロジェクト名', '役割', '担当', '役割・規模', '使用技術', '言語', '環境', 'DB', 'OS', 'No', 'No.', 'NO', '担当工程', '工程', '規模', '体制']);
const ROLE_LABEL = /^(?:役割|役職|担当|ポジション|立場)\s*[:：]\s*(.+)$/u;
const ASCII_ROLES = ['PMO', 'PM', 'PL', 'SL', 'TL', 'SE', 'PG'];
const JAPANESE_ROLES = ['サブリーダー', 'リーダー', 'メンバー', 'テスター', 'アーキテクト', 'マネージャー', 'スクラムマスター', 'プロダクトオーナー', 'コンサルタント'];

function isoMonth(year: number, month: number): string | null {
  if (year < 1970 || year > 2100 || month < 1 || month > 12) return null;
  return `${String(year)}-${String(month).padStart(2, '0')}`;
}

/** 表のマス・行に分ける（xlsx / docx の表は `\t`、行は `\n`）。 */
function segmentsOf(text: string): string[] {
  return text
    .split(/[\t\n]+/u)
    .map((segment) => segment.replace(/\s{2,}/gu, ' ').trim())
    .filter((segment) => segment !== '');
}

function isNoise(segment: string): boolean {
  if (HEADER_WORDS.has(segment)) return true;
  if (/^\d{1,3}\.?$/u.test(segment)) return true; // 行番号
  if (/^[~〜～\-－ー\s]+$/u.test(segment)) return true;
  if (/^[○●◯◎✓✔〇■□・\s]+$/u.test(segment)) return true; // 工程表の印
  // 期間の長さ（「12ヶ月」「1年3ヶ月」「(2年)」）
  if (/\d/u.test(segment) && /^[(（]?\s*(?:\d+\s*年)?\s*(?:\d+\s*(?:ヶ|か|カ|ケ|ヵ|箇)?月)?\s*間?\s*[)）]?$/u.test(segment)) return true;
  return false;
}

function roleTokensOf(segment: string): string[] {
  const found: { index: number; token: string }[] = [];
  for (const token of ASCII_ROLES) {
    const match = new RegExp(`(?<![A-Za-z])${token}(?![A-Za-z])`, 'u').exec(segment);
    if (match) found.push({ index: match.index, token });
  }
  for (const token of JAPANESE_ROLES) {
    const index = segment.indexOf(token);
    // 「サブリーダー」の中の「リーダー」を二重に数えない
    if (index >= 0 && !found.some((other) => other.token.includes(token) && other.index <= index && index < other.index + other.token.length)) {
      found.push({ index, token });
    }
  }
  return found.sort((a, b) => a.index - b.index).map((entry) => entry.token);
}

/** 役割だけが書かれたマス（「PG」「SE/PL」「リーダー」）。 */
function isRoleOnly(segment: string): boolean {
  if (segment.length > 24) return false;
  const tokens = roleTokensOf(segment);
  if (tokens.length === 0) return false;
  let rest = segment;
  for (const token of tokens) rest = rest.replace(token, '');
  return rest.replace(/[\s/／・,、()（）→~〜-]/gu, '').length <= 2;
}

/** 技術名と区切り記号だけのマス（使用技術の欄。業務内容に重ねない）。 */
function isTechOnly(segment: string, technologies: readonly string[]): boolean {
  if (technologies.length === 0) return false;
  let rest = segment.toLocaleLowerCase('en-US');
  for (const name of [...technologies].sort((a, b) => b.length - a.length)) rest = rest.split(name.toLocaleLowerCase('en-US')).join('');
  return rest.replace(/[\s/／・,、()（）:：\-+]|言語|環境|ツール|フレームワーク/gu, '').length <= 2;
}

/**
 * 英数字の技術名を区切り記号で並べたマス（「Java, Spring Boot, Oracle」「Go / gRPC」）。辞書に無い名前も使用技術にする
 * （使用技術の欄は自由入力。業務内容に技術の羅列を混ぜない）。区切りの無い 1 語は判断できないので扱わない。
 */
function techListOf(segment: string): string[] | null {
  const body = segment.replace(/^(?:言語|DB|OS|環境|ツール|フレームワーク|FW|使用技術)\s*[:：]\s*/u, '');
  if (!/^[A-Za-z0-9.#+\-_ /,、・／]+$/u.test(body) || !/[,、・/／]/u.test(body)) return null;
  const tokens = body.split(/[,、・/／]/u).map((token) => token.trim()).filter((token) => /[A-Za-z]/u.test(token) && token.length <= 40);
  return tokens.length === 0 ? null : tokens;
}

function clip(text: string, max: number): string {
  return text.length <= max ? text : text.slice(0, max).trimEnd();
}

function joinTechnologies(names: readonly string[]): string {
  let out = '';
  for (const name of names) {
    const next = out === '' ? name : `${out}, ${name}`;
    if (next.length > TECHNOLOGIES_MAX) break;
    out = next;
  }
  return out;
}

/**
 * スキルシートの文字から経歴の行を読む。読めなければ空配列。
 * @param currentMonth JST の `YYYY-MM`（これより先の開始は経歴にしない）
 * @param skillDictionary 技術名の辞書（表記）
 */
export function careerRowsFromSheetText(text: string, currentMonth: string, skillDictionary: readonly string[]): readonly SheetCareerRow[] {
  const normalized = text.normalize('NFKC').replace(/\r\n?/gu, '\n');
  const matches: { start: number; end: number; from: string; to: string | null }[] = [];
  for (const match of normalized.matchAll(PERIOD)) {
    const from = isoMonth(Number(match[1]), Number(match[2]));
    if (from === null || from > currentMonth) continue;
    let to: string | null = null;
    if (match[3] !== undefined) {
      to = isoMonth(Number(match[3]), Number(match[4]));
      if (to === null || to < from) continue;
    }
    matches.push({ start: match.index, end: match.index + match[0].length, from, to });
  }

  // 行の手前（同じ行の左側のマス）に案件名があるシートもあるので、各行は「期間がある行の先頭」から始める。
  const rowStarts = matches.map((match, index) => {
    const lineStart = normalized.lastIndexOf('\n', match.start) + 1;
    return Math.max(lineStart, index === 0 ? 0 : (matches[index - 1]?.end ?? 0));
  });

  const rows: SheetCareerRow[] = [];
  for (const [index, match] of matches.entries()) {
    const before = normalized.slice(rowStarts[index] ?? match.start, match.start);
    const block = normalized.slice(match.end, rowStarts[index + 1] ?? normalized.length);

    const segments: string[] = [];
    for (const segment of [...segmentsOf(before), ...segmentsOf(block)]) {
      if (SECTION_END.test(segment)) break;
      segments.push(segment);
    }
    const blockText = segments.join('\n');
    // 技術名はシートに書かれた順に並べる（辞書の順にしない）。
    const lowered = blockText.toLocaleLowerCase('en-US');
    const technologies = [...intakeSkillsForAi(blockText, skillDictionary)].sort(
      (a, b) => lowered.indexOf(a.toLocaleLowerCase('en-US')) - lowered.indexOf(b.toLocaleLowerCase('en-US')),
    );
    if (technologies.length === 0 && EDUCATION.test(blockText.slice(0, 120))) continue;

    let role = '';
    const body: string[] = [];
    const listed: string[] = [];
    for (const segment of segments) {
      if (isNoise(segment)) continue;
      const labeled = ROLE_LABEL.exec(segment);
      if (labeled?.[1] !== undefined && role === '') {
        role = labeled[1].trim();
        continue;
      }
      // 🔴 役割（「SE/PL」）を技術の羅列より先に見る（どちらも英字を区切り記号で並べるため）。
      if (isRoleOnly(segment)) {
        if (role === '') role = segment;
        continue;
      }
      const list = techListOf(segment);
      if (list !== null) {
        listed.push(...list);
        continue;
      }
      if (isTechOnly(segment, technologies)) continue;
      if (!body.includes(segment)) body.push(segment);
    }
    if (body.length === 0) continue;
    // 役割が書かれていなければ、先頭の行（たいてい案件名）を見出しにする（#16 は役割を必須とする）。
    if (role === '') role = body[0] ?? '';
    rows.push({
      periodFrom: match.from,
      periodTo: match.to,
      role: clip(role, ROLE_MAX),
      description: clip(body.join('\n'), DESCRIPTION_MAX),
      // 表に並べてある順を先に、本文から辞書で拾った名前を後に（大文字小文字を区別せずに重ねない）。
      technologies: joinTechnologies(
        [...listed, ...technologies].filter(
          (name, position, all) => all.findIndex((other) => other.toLocaleLowerCase('en-US') === name.toLocaleLowerCase('en-US')) === position,
        ),
      ),
    });
    if (rows.length >= ROWS_MAX) break;
  }
  return rows;
}
