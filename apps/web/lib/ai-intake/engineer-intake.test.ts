import { describe, expect, it } from 'vitest';
import { ENGINEER_INITIALS_PATTERN } from '../engineers/schemas';
import { availableFromOf, engineerIntakeFromText, INTAKE_INITIALS_PATTERN, jstToday, unitPriceOf } from './engineer-intake';

const TODAY = '2026-12-03';
const DICTIONARY = ['Java', 'AWS', 'Spring Boot', 'Go', 'TypeScript', 'React'];

describe('engineerIntakeFromText', () => {
  it('reads the copy-summary format back into every field', () => {
    const text = [
      '【氏名】Y.Y(29歳/男性)',
      '【所属】弊社プロパー',
      '【在住】東京都',
      '【稼働】2027年1月～',
      '【単金】81万円',
      '【勤務形態】週2回まで出社可能',
      '【スキル】',
      'Java(5年), AWS(3年), Spring Boot(2年)',
      '【並行】待機予定',
      '【備考】',
      '・面談は平日夜可',
      '・長期希望',
      '【経歴サマリ】',
      '金融系の基幹システムで要件定義から運用まで担当。',
    ].join('\n');
    const result = engineerIntakeFromText(text, TODAY, DICTIONARY);
    expect(result.values).toEqual({
      initials: 'Y.Y',
      gender: 'MALE',
      employmentType: 'PROPER',
      residencePrefecture: '13',
      availableFrom: '2027-01-01',
      unitPrice: '810000',
      remoteMode: 'PARTIAL_REMOTE',
      officeDaysPerWeek: '2',
      availability: 'STANDBY_SCHEDULED',
      publicMemo: '面談は平日夜可\n長期希望',
      careerSummary: '金融系の基幹システムで要件定義から運用まで担当。',
    });
    expect(result.ageText).toBe('29歳');
    expect(result.skillNames).toEqual(expect.arrayContaining(['Java', 'AWS', 'Spring Boot']));
    expect(result.skillYears).toEqual({ java: 5, aws: 3, 'spring boot': 2 });
  });

  it('reads label / value cells from a spreadsheet-like table', () => {
    const text = [
      '技術経歴書',
      '氏名\t山田 太郎\t性別\t男\t年齢\t35',
      '最寄駅\t横浜駅（神奈川県）',
      '稼働可能日\t即日',
      '希望単価\t70〜75万',
      'メール\tyamada@example.com\t電話\t090-1234-5678',
      '言語\tTypeScript\t4年\tReact\t3年',
    ].join('\n');
    const result = engineerIntakeFromText(text, TODAY, DICTIONARY);
    expect(result.values.displayName).toBe('山田 太郎');
    expect(result.values.initials).toBeUndefined();
    expect(result.values.gender).toBe('MALE');
    expect(result.ageText).toBe('35歳');
    expect(result.values.residencePrefecture).toBe('14');
    expect(result.values.nearestStation).toBe('横浜駅(神奈川県)');
    expect(result.values.availableFrom).toBe(TODAY);
    expect(result.values.unitPrice).toBe('750000');
    expect(result.values.contactEmail).toBe('yamada@example.com');
    expect(result.values.contactPhone).toBe('090-1234-5678');
    expect(result.skillYears).toEqual({ typescript: 4, react: 3 });
  });

  it('reads the nearest station from its own line or from the residence line', () => {
    expect(engineerIntakeFromText('【在住】東京都\n【最寄駅】JR 渋谷駅', TODAY, DICTIONARY).values).toMatchObject({ residencePrefecture: '13', nearestStation: 'JR 渋谷駅' });
    expect(engineerIntakeFromText('【在住】神奈川県（最寄: 武蔵小杉駅）', TODAY, DICTIONARY).values).toMatchObject({ residencePrefecture: '14', nearestStation: '武蔵小杉駅' });
    expect(engineerIntakeFromText('【在住】東京都', TODAY, DICTIONARY).values.nearestStation).toBeUndefined();
  });

  it('does not invent values it cannot read', () => {
    const result = engineerIntakeFromText('Javaが得意です。よろしくお願いします。', TODAY, DICTIONARY);
    expect(result.values).toEqual({});
    expect(result.ageText).toBeNull();
    expect(result.skillNames).toEqual(['Java']);
    expect(result.skillYears).toEqual({});
  });

  it('does not take a surname as initials', () => {
    expect(engineerIntakeFromText('【氏名】SATO', TODAY, DICTIONARY).values.initials).toBeUndefined();
    expect(engineerIntakeFromText('【氏名】TY', TODAY, DICTIONARY).values.initials).toBe('T.Y');
  });

  it('reads work styles', () => {
    const style = (line: string) => engineerIntakeFromText(`【勤務形態】${line}`, TODAY, DICTIONARY).values;
    expect(style('フルリモート')).toMatchObject({ remoteMode: 'FULL_REMOTE' });
    expect(style('常駐可')).toMatchObject({ remoteMode: 'ONSITE_ONLY' });
    expect(style('週3リモート')).toMatchObject({ remoteMode: 'PARTIAL_REMOTE', officeDaysPerWeek: '2' });
  });
});

describe('availableFromOf / unitPriceOf', () => {
  it('resolves a month without a year to the next occurrence', () => {
    expect(availableFromOf('1月上旬', TODAY)).toBe('2027-01-01');
    expect(availableFromOf('12月15日～', TODAY)).toBe('2026-12-15');
    expect(availableFromOf('2027/2/30', TODAY)).toBeUndefined();
  });

  it('reads prices in man-yen and yen and skips ambiguous ones', () => {
    expect(unitPriceOf('80万円')).toBe('800000');
    expect(unitPriceOf('800,000円')).toBe('800000');
    expect(unitPriceOf('65.5万')).toBe('655000');
    expect(unitPriceOf('5000')).toBeUndefined();
  });
});

it('keeps the initials pattern in step with the API schema', () => {
  expect(INTAKE_INITIALS_PATTERN.source).toBe(ENGINEER_INITIALS_PATTERN.source);
});

it('jstToday shifts UTC to JST', () => {
  expect(jstToday(new Date('2026-12-02T15:30:00Z'))).toBe('2026-12-03');
});
