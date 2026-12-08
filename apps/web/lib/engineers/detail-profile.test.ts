// apps/web/lib/engineers/detail-profile.test.ts
// ✅ 2026-12-04: `S-006` 改訂 50〜52（プロフィールヘッダー / セクションの行 / タイムライン / 右カラム）の表示値。
// 🔴 固定するのは ①重要項目の未登録は「未設定」、補足項目は省略 ②登録されていない情報を作らない
//    ③経験年数を習熟度にしない・年数が無ければ空 の 3 点。
import { describe, expect, it } from 'vitest';
import { t } from '@ses/i18n';
import type { SkillSheetVersionView } from '../skill-sheets/service';
import {
  engineerBasicRows,
  engineerCareerTimeline,
  engineerConditionRows,
  engineerContactRows,
  engineerProfileFacts,
  engineerProfileSubline,
  engineerSkillGroups,
  engineerSkillSheetItems,
  formatCareerDuration,
  formatFileSize,
  splitTechnologies,
} from './detail-profile';
import type { EngineerDetailView } from './service';

const UNSET = t('engineers.detail.unset');
const OWNERSHIP = '自社所属';

function view(overrides: Partial<EngineerDetailView> = {}): EngineerDetailView {
  return {
    id: '01930000-0000-7000-8000-0000000000e1',
    displayName: '架空 太郎',
    ownership: 'HOST',
    availability: 'WORKING',
    availableFrom: '2026-10-01',
    unitPriceMin: 750000,
    unitPriceMax: 750000,
    prefecture: '13',
    remoteMode: 'FULL_REMOTE',
    preferenceNote: null,
    skills: [],
    careers: [],
    ...overrides,
  };
}

function sheet(overrides: Partial<SkillSheetVersionView> = {}): SkillSheetVersionView {
  return {
    id: 's1',
    version: 3,
    uploadedAt: '2026-11-20T03:00:00.000Z',
    uploadedByName: null,
    scanStatus: 'CLEAN',
    isLatest: true,
    note: null,
    contentType: 'application/pdf',
    byteSize: 1_258_291,
    ...overrides,
  };
}

const jstDay = (iso: string): string => iso.slice(0, 10);

describe('engineerProfileFacts（ヘッダー中央の 3 項目。改訂 52）', () => {
  it('単価・稼働可能時期・希望勤務形態を並べる（🔴 勤務地は出さない）', () => {
    const facts = engineerProfileFacts(view());
    expect(facts.map((fact) => fact.key)).toEqual(['unitPrice', 'availableFrom', 'remoteMode']);
    expect(facts[0]?.value).toBe(`750,000 ${t('engineers.unitPrice.unit')}`);
    expect(facts[1]?.value).toBe('2026/10/01');
    expect(facts.every((fact) => !fact.unset)).toBe(true);
  });

  it('🔴 未登録は「—」ではなく「未設定」', () => {
    const facts = engineerProfileFacts(view({ unitPriceMin: null, unitPriceMax: null, availableFrom: null, remoteMode: null }));
    expect(facts.map((fact) => fact.value)).toEqual([UNSET, UNSET, UNSET]);
    expect(facts.every((fact) => fact.unset)).toBe(true);
  });

  it('氏名の下の補足は登録のある項目だけ', () => {
    expect(engineerProfileSubline(view())).toBeNull();
    expect(engineerProfileSubline(view({ initials: 'Y.Y', gender: 'MALE' }))).toBe(`Y.Y ・ ${t('engineers.gender.MALE')}`);
  });
});

describe('セクションの行（登録画面と同じ切り方。改訂 52）', () => {
  it('🔴 基本情報は未登録でも行を残す（何を登録できるかが見える）。在住地・最寄り駅は自社の人材だけ', () => {
    const host = engineerBasicRows(view(), true);
    expect(host.map((row) => row.key)).toEqual(['displayName', 'initials', 'gender', 'residencePrefecture', 'nearestStation']);
    expect(host.filter((row) => row.unset).map((row) => row.value)).toEqual([UNSET, UNSET, UNSET, UNSET]);
    expect(engineerBasicRows(view(), false).map((row) => row.key)).toEqual(['displayName', 'initials', 'gender']);
    const filled = engineerBasicRows(view({ residencePrefecture: '14', nearestStation: '新宿駅' }), true);
    expect(filled.find((row) => row.key === 'residencePrefecture')?.value).toBe('神奈川県');
    expect(filled.find((row) => row.key === 'nearestStation')?.value).toBe('新宿駅');
  });

  it('稼働情報・営業条件（🔴 勤務地は出さない。所属区分は渡された語のまま）', () => {
    const rows = engineerConditionRows(view({ utilizationRate: 80, preferenceNote: '長期希望' }), OWNERSHIP);
    expect(rows.map((row) => row.key)).toEqual(['availability', 'availableFrom', 'utilizationRate', 'unitPrice', 'ownership', 'remoteMode', 'preferenceNote']);
    expect(rows.find((row) => row.key === 'utilizationRate')?.value).toBe('80%');
    expect(rows.find((row) => row.key === 'ownership')?.value).toBe(OWNERSHIP);
    expect(rows.map((row) => row.key)).not.toContain('prefecture');
  });

  it('連絡先は 2 項目（未登録は「未設定」）', () => {
    expect(engineerContactRows({ email: 'a@example.com', phone: null }).map((row) => [row.key, row.value])).toEqual([
      ['contactEmail', 'a@example.com'],
      ['contactPhone', UNSET],
    ]);
  });
});

describe('経歴のタイムライン', () => {
  it('期間の長さ（開始月と終了月を含む）', () => {
    expect(formatCareerDuration('2023-04', '2025-11', '2026-12')).toBe('2年8ヶ月');
    expect(formatCareerDuration('2020-04', '2023-03', '2026-12')).toBe('3年');
    expect(formatCareerDuration('2026-05', null, '2026-12')).toBe('8ヶ月');
  });

  it('🔴 読めない・逆転した期間は長さを作らない', () => {
    expect(formatCareerDuration('2024-13', null, '2026-12')).toBeNull();
    expect(formatCareerDuration('2026-05', '2026-01', '2026-12')).toBeNull();
  });

  it('使用技術をタグに分ける（区切り文字・重複）', () => {
    expect(splitTechnologies('Java, AWS、Terraform／Java\nSpring')).toEqual(['Java', 'AWS', 'Terraform', 'Spring']);
    expect(splitTechnologies('')).toEqual([]);
  });

  it('🔴 空白を挟まない半角 `/` は技術名の一部（CI/CD・PL/SQL・C/C++ を分けない）', () => {
    expect(splitTechnologies('CI/CD, PL/SQL、C/C++\nTCP/IP')).toEqual(['CI/CD', 'PL/SQL', 'C/C++', 'TCP/IP']);
    expect(splitTechnologies('Java / Spring')).toEqual(['Java', 'Spring']);
    expect(splitTechnologies('Java /Spring')).toEqual(['Java', 'Spring']);
  });

  it('🔴 並びは応答の順のまま（ソートし直さない）', () => {
    const items = engineerCareerTimeline(
      [
        { id: 'b', periodFrom: '2020-04', periodTo: '2023-03', role: 'SE', description: 'x', technologies: 'Java', source: 'MANUAL', skillSheetExtractionId: null },
        { id: 'a', periodFrom: '2023-04', periodTo: null, role: 'PL', description: 'y', technologies: '', source: 'MANUAL', skillSheetExtractionId: null },
      ],
      '2026-12',
    );
    expect(items.map((item) => item.id)).toEqual(['b', 'a']);
    expect(items[1]?.period).toBe(`2023/04 〜 ${t('engineers.detail.timeline.present')}`);
    expect(items[1]?.technologies).toEqual([]);
  });
});

describe('基本情報タブ: スキル（分類 + 経験年数）', () => {
  const skills = [
    { skillId: 'k1', name: 'AWS', yearsOfExperience: 3, level: null, category: 'CLOUD' },
    { skillId: 'k2', name: 'Java', yearsOfExperience: 5.9, level: null, category: 'LANGUAGE' },
    { skillId: 'k3', name: 'Git', yearsOfExperience: 0.5, level: null, category: 'TOOL' },
  ];

  it('辞書のカテゴリ順に分類し、辞書外は最後', () => {
    const groups = engineerSkillGroups(skills, [{ label: 'COBOL', yearsOfExperience: 2 }]);
    expect(groups.map((group) => group.key)).toEqual(['LANGUAGE', 'CLOUD', 'TOOL', 'free']);
    expect(groups[3]?.items).toEqual([{ name: 'COBOL', years: `2 ${t('engineers.detail.years.unit')}` }]);
  });

  it('🔴 年数は切り捨て。1 年未満は年数を出さない', () => {
    const groups = engineerSkillGroups(skills, []);
    expect(groups[0]?.items).toEqual([{ name: 'Java', years: `5 ${t('engineers.detail.years.unit')}` }]);
    expect(groups[2]?.items).toEqual([{ name: 'Git', years: null }]);
  });
});

describe('右カラム: スキルシート', () => {
  it('形式のラベル・サイズ・日付・検査状態', () => {
    const [item] = engineerSkillSheetItems([sheet()], jstDay);
    expect(item).toMatchObject({ format: 'PDF', title: 'スキルシート v3', size: '1.2 MB', uploadedOn: '2026/11/20', isLatest: true, scanLabel: t('skillSheets.scanStatus.CLEAN') });
    expect(formatFileSize(2048)).toBe('2 KB');
  });
});
