import { describe, expect, it } from 'vitest';
import { partnerDetailPreferencesSchema } from './detail-preferences';

describe('パートナーのステータス更新', () => {
  const nda = {
    section: 'nda',
    ndaSigned: 'signed',
    ndaSignedOn: '2026-12-08',
    ndaDocumentUrl: 'https://example.test/documents/nda',
  };

  it('締結日を日付として保存し、別の区分の入力を取り込まない', () => {
    expect(partnerDetailPreferencesSchema.parse({ ...nda, externalContentVisible: 'private' })).toEqual({
      section: 'nda',
      ndaSigned: true,
      ndaSignedOn: new Date('2026-12-08T00:00:00.000Z'),
      ndaDocumentUrl: nda.ndaDocumentUrl,
    });
  });

  it.each(['javascript:alert(1)', 'data:text/html,test', 'file:///tmp/agreement'])(
    '契約書のリンクに HTTP(S) 以外の URL を保存しない',
    (ndaDocumentUrl) => {
      expect(partnerDetailPreferencesSchema.safeParse({ ...nda, ndaDocumentUrl }).success).toBe(false);
    },
  );

  it('存在しない日付を拒否し、未登録の日付とリンクは空欄にできる', () => {
    expect(partnerDetailPreferencesSchema.safeParse({ ...nda, ndaSignedOn: '2026-02-30' }).success).toBe(false);
    expect(partnerDetailPreferencesSchema.parse({
      ...nda, ndaSigned: 'unsigned', ndaSignedOn: '', ndaDocumentUrl: '',
    })).toEqual({ section: 'nda', ndaSigned: false, ndaSignedOn: null, ndaDocumentUrl: null });
  });
});
