// apps/web/lib/engineers/detail-edit-payload.test.ts
// `S-006` 改訂 51〜52 のセクション編集が #16 に送る body を固定する。
// 🔴 取引先の人材（`canUseResidence = false`）では所属区分・在住・最寄り駅を載せない ——
//    #16 のサーバ側は所属区分だけを拒否するので、在住・最寄り駅はここが唯一の止め（レビュー指摘）。
import { describe, expect, it } from 'vitest';
import { basicPatch, careersAfterDelete, careersAfterSave, careersAfterSheetImport, skillsPayload, type BasicDraft, type CareerDraftRow } from './detail-edit-payload';

const BASE: BasicDraft = {
  displayName: 'サンプル 一郎',
  initials: 'S.I',
  gender: 'MALE',
  residencePrefecture: '13',
  nearestStation: '新宿駅',
  availability: 'STANDBY',
  availableFrom: '2026-11-30',
  utilizationRate: '100',
  unitPrice: '650000',
  employmentType: 'PROPER',
  affiliationKind: 'OWN',
  desiredUnitPrice: '',
  affiliationLabel: '',
  commercialTier: '',
  remoteMode: 'PARTIAL_REMOTE',
  officeDaysPerWeek: '2',
  preferenceNote: '長期希望',
  contactEmail: 'a@example.com',
  contactPhone: '',
  careerSummary: 'サマリ',
};

describe('basicPatch', () => {
  it('変わっていなければ空（何も送らない）', () => {
    expect(basicPatch(BASE, { ...BASE }, true)).toEqual({});
  });

  it('変わった項目だけを載せる（前後の空白は変更とみなさない）', () => {
    expect(basicPatch(BASE, { ...BASE, nearestStation: '品川駅', initials: ' S.I ' }, true)).toEqual({ nearestStation: '品川駅' });
  });

  it('🔴 取引先の人材では所属区分・所属・本人希望単価・所属企業・商流・在住・最寄り駅を下書きが変わっていても載せない', () => {
    const patch = basicPatch(
      BASE,
      { ...BASE, employmentType: 'FREELANCE', desiredUnitPrice: '600000', affiliationKind: 'BP', affiliationLabel: '架空', commercialTier: '2', residencePrefecture: '27', nearestStation: '梅田駅', initials: 'Y.Y' },
      false,
    );
    expect(patch).toEqual({ initials: 'Y.Y' });
  });

  it('単価は 1 つの値を下限・上限の両方に入れる。空にすると両方 null', () => {
    expect(basicPatch(BASE, { ...BASE, unitPrice: '700000' }, true)).toEqual({ unitPriceMin: 700000, unitPriceMax: 700000 });
    expect(basicPatch(BASE, { ...BASE, unitPrice: '' }, true)).toEqual({ unitPriceMin: null, unitPriceMax: null });
  });

  it('出社日数は「週◯回まで出社」のときだけ。他の形態では null', () => {
    expect(basicPatch(BASE, { ...BASE, officeDaysPerWeek: '3' }, true)).toEqual({ remoteMode: 'PARTIAL_REMOTE', officeDaysPerWeek: 3 });
    expect(basicPatch(BASE, { ...BASE, remoteMode: 'FULL_REMOTE' }, true)).toEqual({ remoteMode: 'FULL_REMOTE', officeDaysPerWeek: null });
  });

  it('🔴 在住地を変えたら勤務地（prefecture）も同じ値にする（登録画面と同じ）', () => {
    expect(basicPatch(BASE, { ...BASE, residencePrefecture: '14' }, true)).toEqual({ residencePrefecture: '14', prefecture: '14' });
    expect(basicPatch(BASE, { ...BASE, residencePrefecture: '' }, true)).toEqual({ residencePrefecture: null, prefecture: null });
  });

  it('稼働状況・稼働率・連絡先', () => {
    expect(basicPatch(BASE, { ...BASE, availability: 'WORKING', utilizationRate: '80', contactPhone: '090-0000-0000', contactEmail: '' }, true)).toEqual({
      availability: 'WORKING',
      utilizationRate: 80,
      contactPhone: '090-0000-0000',
      contactEmail: null,
    });
  });

  it('本人希望単価はフリーランスのときだけ値を送り、プロパーに戻すと null', () => {
    expect(basicPatch(BASE, { ...BASE, employmentType: 'FREELANCE', desiredUnitPrice: '600000' }, true)).toEqual({
      employmentType: 'FREELANCE',
      desiredUnitPrice: 600000,
    });
    const freelance = { ...BASE, employmentType: 'FREELANCE', desiredUnitPrice: '600000' };
    expect(basicPatch(freelance, { ...freelance, employmentType: 'PROPER' }, true)).toEqual({ employmentType: 'PROPER', desiredUnitPrice: null });
  });

  it('所属企業・商流は所属が BP のときだけ値を送り、自社に戻すと null（Issue #254 の既定）', () => {
    expect(basicPatch(BASE, { ...BASE, affiliationKind: 'BP', affiliationLabel: '架空システム', commercialTier: '2' }, true)).toEqual({
      affiliationKind: 'BP',
      affiliationLabel: '架空システム',
      commercialTier: 2,
    });
    const bp = { ...BASE, affiliationKind: 'BP', affiliationLabel: '架空システム', commercialTier: '2' };
    expect(basicPatch(bp, { ...bp, affiliationKind: 'OWN' }, true)).toEqual({ affiliationKind: 'OWN', affiliationLabel: null, commercialTier: null });
  });

  it('空にした任意項目は null を送る', () => {
    expect(basicPatch(BASE, { ...BASE, preferenceNote: '  ' }, true)).toEqual({ preferenceNote: null });
  });

  it('氏名が空なら null（保存させない）', () => {
    expect(basicPatch(BASE, { ...BASE, displayName: '  ' }, true)).toBeNull();
  });
});

const row = (id: string | null, role: string): CareerDraftRow => ({
  id,
  periodFrom: '2020-04',
  periodTo: '2021-03',
  ongoing: false,
  role,
  description: '業務',
  technologies: 'Java',
});

describe('経歴の置き換え', () => {
  const stored = [row('c1', 'PG'), row('c2', 'PL')];

  it('追加: 既存行は id つきのまま、新しい行は id なしで末尾に足した全集合', () => {
    const next = careersAfterSave(stored, row(null, 'SE'));
    expect(next.map((item) => ('id' in item ? item.id : null))).toEqual(['c1', 'c2', null]);
    expect(next[2]).not.toHaveProperty('id');
  });

  it('編集: 同じ id の行だけを置き換え、他の行も送る', () => {
    const next = careersAfterSave(stored, { ...row('c2', 'PM'), ongoing: true });
    expect(next).toHaveLength(2);
    expect(next[1]).toEqual({ id: 'c2', periodFrom: '2020-04', periodTo: null, role: 'PM', description: '業務', technologies: 'Java' });
    expect(next[0]).toMatchObject({ id: 'c1', role: 'PG' });
  });

  it('削除: その行だけを除いた全集合（残りは id つき）', () => {
    expect(careersAfterDelete(stored, 'c1')).toEqual([
      { id: 'c2', periodFrom: '2020-04', periodTo: '2021-03', role: 'PL', description: '業務', technologies: 'Java' },
    ]);
  });
});

describe('スキルの置き換え', () => {
  it('辞書のスキル（レベルを保つ）と辞書外のスキルをすべて送る', () => {
    const years = (value: string): number => (value === '' ? 0 : Math.floor(Number(value)));
    expect(
      skillsPayload(
        [
          { skillId: 's-java', years: '3', level: 4 },
          { skillId: 's-go', years: '', level: null },
        ],
        [{ label: 'COBOL', years: '2.7' }],
        years,
      ),
    ).toEqual({
      skills: [
        { skillId: 's-java', yearsOfExperience: 3, level: 4 },
        { skillId: 's-go', yearsOfExperience: 0, level: null },
      ],
      freeSkills: [{ label: 'COBOL', yearsOfExperience: 2 }],
    });
  });
});

describe('careersAfterSheetImport', () => {
  const stored: CareerDraftRow[] = [
    { id: 'a', periodFrom: '2019-04', periodTo: '2021-03', ongoing: false, role: 'PG', description: '旧', technologies: '' },
    { id: 'b', periodFrom: '2015-04', periodTo: '2016-03', ongoing: false, role: 'PG', description: '手入力だけの行', technologies: '' },
  ];

  it('replaces rows with the same period, adds the rest and never deletes', () => {
    const result = careersAfterSheetImport(stored, [
      { periodFrom: '2019-04', periodTo: '2021-03', role: 'PG', description: '新', technologies: 'Java' },
      { periodFrom: '2021-04', periodTo: null, role: 'SE', description: 'EC', technologies: '' },
    ]);
    expect(result.updated).toBe(1);
    expect(result.added).toBe(1);
    expect(result.careers).toEqual([
      { id: 'a', periodFrom: '2019-04', periodTo: '2021-03', role: 'PG', description: '新', technologies: 'Java' },
      { id: 'b', periodFrom: '2015-04', periodTo: '2016-03', role: 'PG', description: '手入力だけの行', technologies: '' },
      { periodFrom: '2021-04', periodTo: null, role: 'SE', description: 'EC', technologies: '' },
    ]);
  });

  it('counts nothing when the sheet matches what is stored', () => {
    const result = careersAfterSheetImport(stored, [{ periodFrom: '2015-04', periodTo: '2016-03', role: 'PG', description: '手入力だけの行', technologies: '' }]);
    expect({ added: result.added, updated: result.updated }).toEqual({ added: 0, updated: 0 });
  });

  it('does not match an ongoing row with a closed one', () => {
    const result = careersAfterSheetImport(
      [{ id: 'c', periodFrom: '2021-04', periodTo: '', ongoing: true, role: 'SE', description: 'x', technologies: '' }],
      [{ periodFrom: '2021-04', periodTo: '2022-03', role: 'SE', description: 'y', technologies: '' }],
    );
    expect(result.added).toBe(1);
  });
});
