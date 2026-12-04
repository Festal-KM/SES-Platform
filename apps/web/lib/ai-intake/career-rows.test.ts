import { describe, expect, it } from 'vitest';
import { careerRowsFromSheetText } from './career-rows';

const MONTH = '2026-12';
const DICTIONARY = ['Java', 'Spring Boot', 'Oracle', 'AWS', 'TypeScript', 'React', 'PostgreSQL'];

describe('careerRowsFromSheetText', () => {
  it('reads table rows of an xlsx sheet (tab-separated cells)', () => {
    const text = [
      '氏名\tY.Y\t年齢\t29歳',
      '生年月日\t1997年5月',
      'No\t期間\t業務内容\t役割\t使用技術',
      '1\t2019年4月～2021年3月\t金融系 勘定系システム更改\tPG\tJava, Oracle',
      '\t\t詳細設計・製造・単体テストを担当\t\t',
      '2\t2021年4月 ～ 現在\tECサイトのリプレイス\tSE/PL\tTypeScript, React, AWS',
      '\t\t要件定義から運用まで。5名のチームを取りまとめ\t\t',
      '自己PR',
      '粘り強く取り組みます。',
    ].join('\n');
    expect(careerRowsFromSheetText(text, MONTH, DICTIONARY)).toEqual([
      {
        periodFrom: '2019-04',
        periodTo: '2021-03',
        role: 'PG',
        description: '金融系 勘定系システム更改\n詳細設計・製造・単体テストを担当',
        technologies: 'Java, Oracle',
      },
      {
        periodFrom: '2021-04',
        periodTo: null,
        role: 'SE/PL',
        description: 'ECサイトのリプレイス\n要件定義から運用まで。5名のチームを取りまとめ',
        technologies: 'TypeScript, React, AWS',
      },
    ]);
  });

  it('reads slash dates, labeled roles and an open end as ongoing', () => {
    const text = ['2022/10～', '物流システムの新規開発', '役割：リーダー', '言語：Java / Spring Boot / PostgreSQL'].join('\n');
    expect(careerRowsFromSheetText(text, MONTH, DICTIONARY)).toEqual([
      { periodFrom: '2022-10', periodTo: null, role: 'リーダー', description: '物流システムの新規開発', technologies: 'Java, Spring Boot, PostgreSQL' },
    ]);
  });

  it('uses the first line as the heading when no role is written', () => {
    const [row] = careerRowsFromSheetText('2020年1月～2020年12月\n社内基幹システムの保守\n問い合わせ対応', MONTH, DICTIONARY);
    expect(row?.role).toBe('社内基幹システムの保守');
    expect(row?.description).toBe('社内基幹システムの保守\n問い合わせ対応');
  });

  it('does not treat lone dates, education or future starts as careers', () => {
    const text = ['生年月日 1990年5月', '2009年4月～2013年3月\t○○大学 工学部 卒業', '2027年4月～\t次の案件', '入社 2013年4月'].join('\n');
    expect(careerRowsFromSheetText(text, MONTH, DICTIONARY)).toEqual([]);
  });

  it('drops reversed periods and duration/header noise', () => {
    const text = ['2021年4月～2020年3月\t逆転', '2018年4月～2019年3月\t(12ヶ月)\t●\tテスト工程の自動化\tテスター'].join('\n');
    expect(careerRowsFromSheetText(text, MONTH, DICTIONARY)).toEqual([
      { periodFrom: '2018-04', periodTo: '2019-03', role: 'テスター', description: 'テスト工程の自動化', technologies: '' },
    ]);
  });

  it('moves comma-separated technology lists (even outside the dictionary) out of the description', () => {
    const [row] = careerRowsFromSheetText('2020年1月～2020年12月\t基幹システム保守\tPG\tJava, Oracle, JP1\tGo / gRPC', MONTH, DICTIONARY);
    expect(row?.description).toBe('基幹システム保守');
    expect(row?.technologies).toBe('Java, Oracle, JP1, Go, gRPC');
  });

  it('keeps fields within the #16 limits', () => {
    const [row] = careerRowsFromSheetText(`2020年1月～2020年12月\n${'あ'.repeat(150)}\n${'い'.repeat(2500)}`, MONTH, DICTIONARY);
    expect(row?.role.length).toBe(100);
    expect(row?.description.length).toBe(2000);
  });
});
