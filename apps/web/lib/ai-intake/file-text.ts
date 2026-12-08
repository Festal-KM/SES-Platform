// apps/web/lib/ai-intake/file-text.ts
// ✅ 2026-12-03（宮田の指示「ファイル（スキルシート）からも登録できるようにして」）:
//    スキルシートのファイルから**ブラウザの中で**文字を取り出す。
//
// 🔴 **ファイルの中身をサーバにも AI にも送らない。** 取り出した文字は貼り付けた文と同じ扱いで、
//    `engineer-intake.ts` の規則で読み取る（AI に渡すのは辞書にある技術名だけ。`CLAUDE.md` §3.2）。
// 🔴 原本の保存は登録後に既存の経路（`uploadSkillSheet`。ウイルス検査つき）で行う。ここは読むだけ。
// 🔴 依存を増やさないため、xlsx / docx（どちらも zip の中の XML）は自前で読む。
//    展開はブラウザ標準の `DecompressionStream('deflate-raw')` を使う。PDF だけは `unpdf` を遅延読み込みする。

/** 読み取りの対象にするファイルの大きさの上限（スキルシートの保存の上限より小さくしない）。 */
export const INTAKE_FILE_MAX_BYTES = 10 * 1024 * 1024;
/** zip の展開後の合計の上限（圧縮爆弾を止める）。 */
const UNZIPPED_MAX_BYTES = 40 * 1024 * 1024;
/** 取り出す文字数の上限（貼り付け欄と同じ）。 */
export const INTAKE_TEXT_MAX_LENGTH = 20000;

export type IntakeFileKind = 'XLSX' | 'DOCX' | 'PDF' | 'TEXT';

export type FileTextOutcome =
  | { readonly ok: true; readonly kind: IntakeFileKind; readonly text: string; readonly truncated: boolean }
  | {
      readonly ok: false;
      /**
       * - `UNSUPPORTED` … 読めない形式（.xls / .doc / 画像など）
       * - `LEGACY_OFFICE` … 古い Office 形式（.xls / .doc）。保存し直せば読める
       * - `TOO_LARGE` … 上限超え
       * - `EMPTY` … 文字が 1 つも無い（画像だけの PDF など）
       * - `BROKEN` … 壊れている・パスワード付き
       */
      readonly reason: 'UNSUPPORTED' | 'LEGACY_OFFICE' | 'TOO_LARGE' | 'EMPTY' | 'BROKEN';
    };

export function intakeFileKind(fileName: string): IntakeFileKind | 'LEGACY_OFFICE' | null {
  const extension = fileName.toLowerCase().split('.').pop() ?? '';
  if (extension === 'xlsx' || extension === 'xlsm') return 'XLSX';
  if (extension === 'docx') return 'DOCX';
  if (extension === 'pdf') return 'PDF';
  if (extension === 'txt' || extension === 'csv' || extension === 'tsv' || extension === 'md') return 'TEXT';
  if (extension === 'xls' || extension === 'doc') return 'LEGACY_OFFICE';
  return null;
}

/** 画面の `accept` に渡す値。 */
export const INTAKE_FILE_ACCEPT = '.xlsx,.xlsm,.docx,.pdf,.txt,.csv,.tsv';

// ============================================================================
// zip
// ============================================================================

type ZipEntry = { readonly name: string; readonly method: number; readonly compressedSize: number; readonly offset: number };

function readZipDirectory(bytes: Uint8Array): readonly ZipEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // End of central directory（末尾 22 バイト + コメント最大 65535 バイトの範囲を後ろから探す）。
  let eocd = -1;
  for (let index = bytes.length - 22; index >= Math.max(0, bytes.length - 22 - 65535); index -= 1) {
    if (view.getUint32(index, true) === 0x06054b50) { eocd = index; break; }
  }
  if (eocd < 0) throw new Error('zip: no end of central directory');
  const count = view.getUint16(eocd + 10, true);
  let cursor = view.getUint32(eocd + 16, true);
  const decoder = new TextDecoder();
  const entries: ZipEntry[] = [];
  for (let index = 0; index < count; index += 1) {
    if (cursor + 46 > bytes.length || view.getUint32(cursor, true) !== 0x02014b50) throw new Error('zip: bad central directory');
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const offset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
    entries.push({ name, method, compressedSize, offset });
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

async function inflateRaw(data: Uint8Array, budget: { remaining: number }): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    budget.remaining -= value.byteLength;
    if (budget.remaining < 0) { await reader.cancel(); throw new Error('zip: too large'); }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let position = 0;
  for (const chunk of chunks) { out.set(chunk, position); position += chunk.byteLength; }
  return out;
}

async function readZipText(bytes: Uint8Array, entry: ZipEntry, budget: { remaining: number }): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(entry.offset, true) !== 0x04034b50) throw new Error('zip: bad local header');
  const nameLength = view.getUint16(entry.offset + 26, true);
  const extraLength = view.getUint16(entry.offset + 28, true);
  const start = entry.offset + 30 + nameLength + extraLength;
  const data = bytes.subarray(start, start + entry.compressedSize);
  let raw: Uint8Array;
  if (entry.method === 0) {
    budget.remaining -= data.byteLength;
    if (budget.remaining < 0) throw new Error('zip: too large');
    raw = data;
  } else if (entry.method === 8) {
    raw = await inflateRaw(data, budget);
  } else {
    throw new Error('zip: unsupported method');
  }
  return new TextDecoder().decode(raw);
}

// ============================================================================
// XML（Office の XML は決まった形なので、正規表現で必要な要素だけ拾う）
// ============================================================================

export function decodeXmlEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/** `<x:t>…</x:t>` の文字をつなぐ（ふりがな `<rPh>` は読まない）。 */
function runText(xml: string, tag: string): string {
  const withoutPhonetic = xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '');
  const pattern = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'g');
  let out = '';
  for (const match of withoutPhonetic.matchAll(pattern)) out += decodeXmlEntities(match[1] ?? '');
  return out;
}

function cleanCell(text: string): string {
  // セル内の改行は 1 行のまま空白にする（行・セルの区切りと混ぜない）。
  return text.replace(/[\t\r\n]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

/** 列名（`AB12` の `AB`）を 0 始まりの番号に。 */
function columnIndex(reference: string): number {
  const letters = /^[A-Z]+/.exec(reference)?.[0] ?? '';
  let index = 0;
  for (const letter of letters) index = index * 26 + (letter.charCodeAt(0) - 64);
  return index - 1;
}

/** 1 シートの XML を「行 = 1 行、セル = タブ区切り」の文字にする（空のセルは詰める）。 */
export function xlsxSheetText(sheetXml: string, sharedStrings: readonly string[]): string {
  const lines: string[] = [];
  for (const row of sheetXml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells: { readonly column: number; readonly text: string }[] = [];
    for (const cell of (row[1] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attributes = cell[1] ?? '';
      const body = cell[2] ?? '';
      const type = /\bt="([^"]+)"/.exec(attributes)?.[1] ?? '';
      const reference = /\br="([^"]+)"/.exec(attributes)?.[1] ?? '';
      let text = '';
      if (type === 's') {
        const index = Number(/<v>([\s\S]*?)<\/v>/.exec(body)?.[1] ?? NaN);
        text = Number.isInteger(index) ? (sharedStrings[index] ?? '') : '';
      } else if (type === 'inlineStr') {
        text = runText(body, 't');
      } else {
        text = decodeXmlEntities(/<v>([\s\S]*?)<\/v>/.exec(body)?.[1] ?? '');
      }
      const cleaned = cleanCell(text);
      if (cleaned !== '') cells.push({ column: reference === '' ? cells.length : columnIndex(reference), text: cleaned });
    }
    if (cells.length > 0) lines.push(cells.sort((a, b) => a.column - b.column).map((cell) => cell.text).join('\t'));
  }
  return lines.join('\n');
}

export function xlsxSharedStrings(xml: string): readonly string[] {
  return [...xml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((match) => runText(match[1] ?? '', 't'));
}

/** Word の段落の文字（タブ・改行を保つ）。 */
function docxParagraphText(paragraphXml: string): string {
  let out = '';
  for (const token of paragraphXml.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\/>|<w:cr\/>/g)) {
    if (token[0] === '<w:tab/>') out += '\t';
    else if (token[0] === '<w:br/>' || token[0] === '<w:cr/>') out += '\n';
    else out += decodeXmlEntities(token[1] ?? '');
  }
  return out;
}

/** `word/document.xml` を文字にする（表は「行 = 1 行、セル = タブ区切り」）。 */
export function docxText(documentXml: string): string {
  const body = /<w:body>([\s\S]*)<\/w:body>/.exec(documentXml)?.[1] ?? documentXml;
  const lines: string[] = [];
  // 表と段落を出現順に拾う（入れ子の表は外側の表のセルの中身として平らに読む）。
  for (const block of body.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>|<w:p\b[\s\S]*?<\/w:p>/g)) {
    const xml = block[0];
    if (xml.startsWith('<w:tbl>')) {
      for (const row of xml.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g)) {
        const cells = [...row[0].matchAll(/<w:tc\b[\s\S]*?<\/w:tc>/g)]
          .map((cell) => cleanCell([...cell[0].matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((p) => docxParagraphText(p[0])).join(' ')))
          .filter((cell) => cell !== '');
        if (cells.length > 0) lines.push(cells.join('\t'));
      }
    } else {
      const text = docxParagraphText(xml).replace(/[ \u3000]+$/g, '');
      if (text.trim() !== '') lines.push(text);
    }
  }
  return lines.join('\n');
}

async function xlsxText(bytes: Uint8Array): Promise<string> {
  const entries = readZipDirectory(bytes);
  const budget = { remaining: UNZIPPED_MAX_BYTES };
  const byName = new Map(entries.map((entry) => [entry.name, entry]));
  const shared = byName.get('xl/sharedStrings.xml');
  const sharedStrings = shared === undefined ? [] : xlsxSharedStrings(await readZipText(bytes, shared, budget));
  const sheets = entries
    .filter((entry) => /^xl\/worksheets\/sheet\d+\.xml$/.test(entry.name))
    .sort((a, b) => Number(/(\d+)\.xml$/.exec(a.name)?.[1]) - Number(/(\d+)\.xml$/.exec(b.name)?.[1]));
  const parts: string[] = [];
  for (const sheet of sheets) {
    const text = xlsxSheetText(await readZipText(bytes, sheet, budget), sharedStrings);
    if (text !== '') parts.push(text);
  }
  return parts.join('\n\n');
}

async function docxFileText(bytes: Uint8Array): Promise<string> {
  const entry = readZipDirectory(bytes).find((candidate) => candidate.name === 'word/document.xml');
  if (entry === undefined) throw new Error('docx: no document');
  return docxText(await readZipText(bytes, entry, { remaining: UNZIPPED_MAX_BYTES }));
}

async function pdfText(bytes: Uint8Array): Promise<string> {
  const { extractText, getDocumentProxy } = await import('unpdf');
  const pdf = await getDocumentProxy(bytes);
  const { text } = await extractText(pdf, { mergePages: false });
  return (Array.isArray(text) ? text : [text]).join('\n\n');
}

/** UTF-8 で読めなければ Shift_JIS で読み直す（日本の CSV は Shift_JIS が多い）。 */
export function plainText(bytes: Uint8Array): string {
  const utf8 = new TextDecoder('utf-8').decode(bytes);
  if (!utf8.includes('�')) return utf8.replace(/^\uFEFF/, '');
  try { return new TextDecoder('shift_jis').decode(bytes); } catch { return utf8; }
}

/** CSV の 1 行をタブ区切りに（引用符の中のカンマはそのまま）。 */
function csvToTabs(text: string): string {
  return text.split(/\r?\n/).map((line) => {
    const cells: string[] = [];
    let current = '';
    let quoted = false;
    for (let index = 0; index < line.length; index += 1) {
      const char = line[index]!;
      if (char === '"') {
        if (quoted && line[index + 1] === '"') { current += '"'; index += 1; } else quoted = !quoted;
      } else if (char === ',' && !quoted) { cells.push(current.trim()); current = ''; } else current += char;
    }
    cells.push(current.trim());
    return cells.filter((cell) => cell !== '').join('\t');
  }).filter((line) => line !== '').join('\n');
}

/** ファイルから文字を取り出す。失敗の理由は画面が文言を出し分ける。 */
export async function extractTextFromFile(file: Blob & { readonly name: string }): Promise<FileTextOutcome> {
  const kind = intakeFileKind(file.name);
  if (kind === null) return { ok: false, reason: 'UNSUPPORTED' };
  if (kind === 'LEGACY_OFFICE') return { ok: false, reason: 'LEGACY_OFFICE' };
  if (file.size > INTAKE_FILE_MAX_BYTES) return { ok: false, reason: 'TOO_LARGE' };
  let text: string;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (kind === 'XLSX') text = await xlsxText(bytes);
    else if (kind === 'DOCX') text = await docxFileText(bytes);
    else if (kind === 'PDF') text = await pdfText(bytes);
    else text = file.name.toLowerCase().endsWith('.csv') ? csvToTabs(plainText(bytes)) : plainText(bytes);
  } catch (error) {
    return { ok: false, reason: error instanceof Error && error.message === 'zip: too large' ? 'TOO_LARGE' : 'BROKEN' };
  }
  const normalized = text.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (normalized === '') return { ok: false, reason: 'EMPTY' };
  const truncated = normalized.length > INTAKE_TEXT_MAX_LENGTH;
  return { ok: true, kind, text: truncated ? normalized.slice(0, INTAKE_TEXT_MAX_LENGTH) : normalized, truncated };
}
