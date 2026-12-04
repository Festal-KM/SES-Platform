// apps/web/lib/engineers/copy-summary.test.ts
// ✅ 2026-12-02: 人材のコピペ用サマリ（SES の人材紹介文の形。1 行 1 項目の【見出し】値）。
import { describe, expect, it } from 'vitest';
import {
  ENGINEER_COPY_SUMMARY_EXCLUDED_FIELDS,
  engineerCopySource,
  engineerCopySummary,
  formatUnitPriceManYen,
  fullYearsOld,
  type EngineerCopySource,
} from './copy-summary';
import type { EngineerPanelView, OwnEngineerView } from './list';

const TODAY = '2026-12-02';

function view(overrides: Partial<OwnEngineerView> = {}): OwnEngineerView {
  return {
    id: '01930000-0000-7000-8000-0000000000e1',
    displayName: '架空 太郎',
    ownership: 'HOST',
    primarySkills: [{ skillId: 's1', name: 'Java' }],
    moreSkillCount: 2,
    unitPriceMin: 810000,
    unitPriceMax: 810000,
    availability: 'STANDBY_SCHEDULED',
    availableFrom: '2027-01-01',
    prefecture: '13',
    remoteMode: 'PARTIAL_REMOTE',
    employmentType: 'PROPER',
    residencePrefecture: '13',
    officeDaysPerWeek: 2,
    updatedOn: '2026-09-05',
    ...overrides,
  };
}

function panel(overrides: Partial<EngineerPanelView> = {}): EngineerPanelView {
  return {
    skillYears: [
      { name: 'Java', years: 5 },
      { name: 'AWS', years: 3 },
      { name: 'Go', years: 1.5 },
    ],
    publicMemo: 'リモート併用以上の案件を希望します。\n\n・長期歓迎',
    internalMemo: '社内メモ：面談の評価が高い',
    careerSummary: 'Java を用いた開発実務経験が約 5 年あります。\n要件定義から参画できます。',
    initials: 'Y.Y',
    gender: 'MALE',
    birthDate: '1997-04-10',
    affiliationKind: 'OWN',
    ...overrides,
  };
}

function text(v: Partial<OwnEngineerView> = {}, p: Partial<EngineerPanelView> = {}, today = TODAY): string {
  return engineerCopySummary(engineerCopySource(view(v), panel(p)), today);
}

describe('人材のコピペ用サマリ（2026-12-02 の形）', () => {
  it('氏名 / 所属 / 在住 / 稼働 / 単金 / 勤務形態 / スキル / 並行 / 備考 / 経歴サマリ をこの順で 1 行ずつ出す（空行を挟まない）', () => {
    expect(text()).toBe([
      '【氏名】Y.Y(29歳/男性)',
      '【所属】弊社プロパー',
      '【在住】東京都',
      '【稼働】2027年1月～',
      '【単金】81万円',
      '【勤務形態】週2回まで出社可能',
      '【スキル】',
      'Java(5年), AWS(3年), Go(1年)',
      '【並行】待機予定',
      '【備考】',
      '・リモート併用以上の案件を希望します。',
      '・長期歓迎',
      '【経歴サマリ】',
      '・Java を用いた開発実務経験が約 5 年あります。',
      '・要件定義から参画できます。',
    ].join('\n'));
  });

  it('🔴 氏名・内部メモ・連絡先・更新日を載せない（入力の型にも持たない）', () => {
    const out = text();
    // 🔴 生年月日は年齢の算出だけに使い、日付そのものは出さない。
    expect(out).not.toContain('1997');
    expect(out).not.toContain('04-10');
    expect(out).not.toContain('架空 太郎');
    expect(out).not.toContain('社内メモ');
    expect(out).not.toContain('面談の評価が高い');
    expect(out).not.toContain('2026-09-05');
    const keys = Object.keys(engineerCopySource(view(), panel()));
    for (const excluded of ENGINEER_COPY_SUMMARY_EXCLUDED_FIELDS) expect(keys).not.toContain(excluded);
    expect(ENGINEER_COPY_SUMMARY_EXCLUDED_FIELDS).toContain('internalMemo');
  });

  it('🔴 内部メモだけが書かれていても、その文は 1 文字も出ない', () => {
    const secret = '内部メモの秘密：単価交渉の余地あり';
    const out = text({}, { internalMemo: secret, publicMemo: null, careerSummary: null });
    expect(out).not.toContain(secret);
    expect(out).not.toContain('単価交渉');
    expect(out).not.toContain('【備考】');
  });

  it('【氏名】はイニシャルから組み、無い部分は省く。イニシャルが無ければ行ごと出さない', () => {
    expect(text({}, { birthDate: null })).toContain('【氏名】Y.Y(男性)\n');
    expect(text({}, { gender: null })).toContain('【氏名】Y.Y(29歳)\n');
    expect(text({}, { gender: null, birthDate: null })).toContain('【氏名】Y.Y\n');
    expect(text({}, { gender: 'FEMALE' })).toContain('【氏名】Y.Y(29歳/女性)');
    expect(text({}, { gender: 'OTHER' })).toContain('【氏名】Y.Y(29歳/その他)');
    // 🔴 氏名（displayName）から頭文字を作らない。
    const none = text({ displayName: 'Yamada Yuta' }, { initials: null });
    expect(none).not.toContain('【氏名】');
    expect(none).not.toContain('Y.Y');
    expect(none).not.toContain('Yamada');
    expect(text({}, { initials: '   ' })).not.toContain('【氏名】');
  });

  it('年齢は今日（JST の暦日。呼び出し側が渡す）時点の満年齢。誕生日の当日に 1 つ増える', () => {
    expect(fullYearsOld('1997-04-10', '2027-04-09')).toBe(29);
    expect(fullYearsOld('1997-04-10', '2027-04-10')).toBe(30);
    expect(fullYearsOld('2000-02-29', '2027-02-28')).toBe(26);
    expect(fullYearsOld('2000-02-29', '2027-03-01')).toBe(27);
    expect(fullYearsOld('2030-01-01', TODAY)).toBeNull();
    expect(fullYearsOld('不正', TODAY)).toBeNull();
    expect(text({}, {}, '2027-04-10')).toContain('【氏名】Y.Y(30歳/男性)');
  });

  it('🔴 取引先の人材では所属を出さない（商流）。自社でも雇用区分が未設定なら出さない', () => {
    expect(text({ ownership: 'PARTNER', employmentType: null })).not.toContain('【所属】');
    expect(text({ employmentType: null })).not.toContain('【所属】');
    expect(text({ employmentType: 'FREELANCE' })).toContain('【所属】弊社フリーランス');
  });

  it('稼働: 開始日が今日以前なら「即日～」、未設定は待機中のときだけ「即日～」、それ以外は出さない', () => {
    expect(text({ availableFrom: TODAY })).toContain('【稼働】即日～');
    expect(text({ availableFrom: '2026-11-01' })).toContain('【稼働】即日～');
    expect(text({ availableFrom: '2026-12-03' })).toContain('【稼働】2026年12月～');
    expect(text({ availableFrom: null, availability: 'STANDBY' })).toContain('【稼働】即日～');
    expect(text({ availableFrom: null, availability: 'WORKING' })).not.toContain('【稼働】');
  });

  it('単金は万円（0.1 万円に丸め、末尾の .0 を落とす。上限、無ければ下限）', () => {
    expect(formatUnitPriceManYen(810000, 810000)).toBe('81万円');
    expect(formatUnitPriceManYen(815000, null)).toBe('81.5万円');
    expect(formatUnitPriceManYen(null, 812345)).toBe('81.2万円');
    expect(formatUnitPriceManYen(600000, 750000)).toBe('75万円');
    expect(formatUnitPriceManYen(null, null)).toBe('');
  });

  it('備考・経歴サマリ: 既に「・」「-」で始まる行はそのまま。空の側は見出しごと出さない', () => {
    const memoOnly = text({}, { publicMemo: '- 週 3 日まで', careerSummary: null });
    expect(memoOnly.endsWith('【備考】\n- 週 3 日まで')).toBe(true);
    expect(memoOnly).not.toContain('【経歴サマリ】');
    const careerOnly = text({}, { publicMemo: null, careerSummary: '設計が得意\n・レビュー経験あり' });
    expect(careerOnly.endsWith('【並行】待機予定\n【経歴サマリ】\n・設計が得意\n・レビュー経験あり')).toBe(true);
    expect(careerOnly).not.toContain('【備考】');
  });

  it('✅ 2026-12-04（暫定: Issue #254）: 所属が BP の人材は【所属】を行ごと出さない（BP・所属企業名・商流を載せない）', () => {
    const bp = text({ employmentType: 'FREELANCE' }, { affiliationKind: 'BP' });
    expect(bp).not.toContain('【所属】');
    expect(bp).not.toContain('BP');
    expect(bp).not.toContain('社先');
    expect(text({ employmentType: 'FREELANCE' })).toContain('【所属】弊社フリーランス');
  });

  it('未設定の項目は行ごと出さない（並行は稼働状況なので常に出る）', () => {
    const source: EngineerCopySource = {
      ownership: 'PARTNER',
      employmentType: null,
      affiliationKind: 'OWN',
      residencePrefecture: null,
      availability: 'WORKING',
      availableFrom: null,
      unitPriceMin: null,
      unitPriceMax: null,
      remoteMode: null,
      officeDaysPerWeek: null,
      skillYears: [],
      publicMemo: '   ',
      careerSummary: null,
      initials: null,
      gender: null,
      birthDate: null,
    };
    expect(engineerCopySummary(source, TODAY)).toBe('【並行】稼働中');
  });
});
