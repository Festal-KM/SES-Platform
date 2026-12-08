import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { docxText, extractTextFromFile, intakeFileKind, plainText, xlsxSharedStrings, xlsxSheetText } from './file-text';

/** テスト用の最小の zip（deflate）。 */
function zip(files: Record<string, string>): Uint8Array {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const nameBytes = Buffer.from(name);
    const data = deflateRawSync(Buffer.from(content));
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(Buffer.byteLength(content), 22);
    local.writeUInt16LE(nameBytes.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(Buffer.byteLength(content), 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBytes, data);
    centrals.push(central, nameBytes);
    offset += local.length + nameBytes.length + data.length;
  }
  const centralBytes = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(centralBytes.length, 12);
  end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...locals, centralBytes, end]));
}

function file(name: string, bytes: Uint8Array | string): Blob & { name: string } {
  return Object.assign(new Blob([typeof bytes === 'string' ? bytes : (bytes as BlobPart)]), { name });
}

describe('xlsx', () => {
  const shared = '<sst><si><t>氏名</t></si><si><r><t>Y.</t></r><r><t>Y</t></r><rPh><t>ワイ</t></rPh></si><si><t>Java &amp; AWS</t></si></sst>';
  const sheet = '<worksheet><sheetData><row r="1"><c r="B1" t="s"><v>1</v></c><c r="A1" t="s"><v>0</v></c></row>'
    + '<row r="2"><c r="A2" t="s"><v>2</v></c><c r="C2"><v>5</v></c><c r="D2" t="inlineStr"><is><t>年</t></is></c></row></sheetData></worksheet>';

  it('turns rows into tab-separated lines in column order', () => {
    expect(xlsxSheetText(sheet, xlsxSharedStrings(shared))).toBe('氏名\tY.Y\nJava & AWS\t5\t年');
  });

  it('reads a whole workbook from the zip', async () => {
    const bytes = zip({ 'xl/sharedStrings.xml': shared, 'xl/worksheets/sheet1.xml': sheet });
    const outcome = await extractTextFromFile(file('sheet.xlsx', bytes));
    expect(outcome).toEqual({ ok: true, kind: 'XLSX', text: '氏名\tY.Y\nJava & AWS\t5\t年', truncated: false });
  });
});

describe('docx', () => {
  const document = '<w:document><w:body><w:p><w:r><w:t>技術経歴書</w:t></w:r></w:p>'
    + '<w:tbl><w:tr><w:tc><w:p><w:r><w:t>氏名</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t xml:space="preserve">山田 </w:t></w:r><w:r><w:t>太郎</w:t></w:r></w:p></w:tc></w:tr></w:tbl>'
    + '<w:p><w:r><w:t>【単金】</w:t><w:tab/><w:t>80万円</w:t></w:r></w:p></w:body></w:document>';

  it('keeps paragraphs as lines and table rows as tab-separated cells', () => {
    expect(docxText(document)).toBe('技術経歴書\n氏名\t山田 太郎\n【単金】\t80万円');
  });

  it('reads word/document.xml from the zip', async () => {
    const outcome = await extractTextFromFile(file('sheet.docx', zip({ 'word/document.xml': document })));
    expect(outcome.ok && outcome.text).toBe('技術経歴書\n氏名\t山田 太郎\n【単金】\t80万円');
  });
});

describe('extractTextFromFile', () => {
  it('rejects unsupported, legacy and broken files', async () => {
    expect(await extractTextFromFile(file('photo.png', 'x'))).toEqual({ ok: false, reason: 'UNSUPPORTED' });
    expect(await extractTextFromFile(file('old.xls', 'x'))).toEqual({ ok: false, reason: 'LEGACY_OFFICE' });
    expect(await extractTextFromFile(file('broken.xlsx', 'not a zip'))).toEqual({ ok: false, reason: 'BROKEN' });
    expect(await extractTextFromFile(file('empty.txt', '  \n '))).toEqual({ ok: false, reason: 'EMPTY' });
  });

  it('reads csv as tab-separated lines', async () => {
    const outcome = await extractTextFromFile(file('a.csv', '氏名,"山田, 太郎"\n単価,80万'));
    expect(outcome.ok && outcome.text).toBe('氏名\t山田, 太郎\n単価\t80万');
  });

  it('falls back to Shift_JIS', () => {
    const sjis = new Uint8Array([0x8e, 0x81, 0x96, 0xbc]); // 「氏名」
    expect(plainText(sjis)).toBe('氏名');
  });

  it('classifies extensions', () => {
    expect(intakeFileKind('A.XLSX')).toBe('XLSX');
    expect(intakeFileKind('a.pdf')).toBe('PDF');
    expect(intakeFileKind('a.doc')).toBe('LEGACY_OFFICE');
    expect(intakeFileKind('a.exe')).toBeNull();
  });
});
