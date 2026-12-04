// apps/web/lib/engineers/detail-profile.test.ts
// ✅ 2026-12-04: `S-006` 改訂 50（プロフィールヘッダー / 情報グリッド / タイムライン / 右カラム）の表示値。
// 🔴 固定するのは ①重要項目の未登録は「未設定」、補足項目は省略 ②登録されていない情報を作らない
//    ③経験年数を習熟度にしない・年数が無ければ空 ④活動履歴は画面が読んだ値だけから作る、の 4 点。
import { describe, expect, it } from 'vitest';
import { t } from '@ses/i18n';
import type { SkillSheetVersionView } from '../skill-sheets/service';
import {
  engineerActivityItems,
  engineerBasicGrid,
  engineerCareerTimeline,
  engineerExperienceSummary,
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

describe('engineerProfileFacts（ヘッダー中央の 4 項目）', () => {
  it('単価・稼働可能時期・勤務地・勤務形態を並べる', () => {
    const facts = engineerProfileFacts(view());
    expect(facts.map((fact) => fact.key)).toEqual(['unitPrice', 'availableFrom', 'prefecture', 'remoteMode']);
    expect(facts[0]?.value).toBe(`750,000 ${t('engineers.unitPrice.unit')}`);
    expect(facts[1]?.value).toBe('2026/10/01');
    expect(facts[2]?.value).toBe('東京都');
    expect(facts.every((fact) => !fact.unset)).toBe(true);
  });

  it('🔴 未登録は「—」ではなく「未設定」', () => {
    const facts = engineerProfileFacts(view({ unitPriceMin: null, unitPriceMax: null, availableFrom: null, prefecture: null, remoteMode: null }));
    expect(facts.map((fact) => fact.value)).toEqual([UNSET, UNSET, UNSET, UNSET]);
    expect(facts.every((fact) => fact.unset)).toBe(true);
  });

  it('氏名の下の補足は登録のある項目だけ', () => {
    expect(engineerProfileSubline(view())).toBeNull();
    expect(engineerProfileSubline(view({ initials: 'Y.Y', gender: 'MALE' }))).toBe(`Y.Y ・ ${t('engineers.gender.MALE')}`);
  });
});

describe('engineerBasicGrid（2 列の情報グリッド）', () => {
  it('🔴 補足項目（イニシャル・性別・在住・最寄り駅・希望条件）は未登録なら行ごと省く', () => {
    const grid = engineerBasicGrid(view(), OWNERSHIP);
    expect(grid.left.map((row) => row.key)).toEqual(['ownership']);
    expect(grid.right.map((row) => row.key)).toEqual(['prefecture', 'remoteMode']);
    expect(grid.wide).toBeNull();
  });

  it('登録があれば左右に振り分け、希望条件は全幅', () => {
    const grid = engineerBasicGrid(
      view({ initials: 'Y.Y', gender: 'FEMALE', residencePrefecture: '14', nearestStation: '新宿駅', preferenceNote: '長期希望', employmentType: 'PROPER' }),
      OWNERSHIP,
    );
    expect(grid.left.map((row) => row.key)).toEqual(['ownership', 'initials', 'gender']);
    expect(grid.right.map((row) => row.key)).toEqual(['prefecture', 'residencePrefecture', 'nearestStation', 'remoteMode']);
    expect(grid.wide?.value).toBe('長期希望');
  });

  it('🔴 稼働状況・稼働可能時期・単価はヘッダーにあるので重ねない', () => {
    const grid = engineerBasicGrid(view(), OWNERSHIP);
    const keys = [...grid.left, ...grid.right].map((row) => row.key);
    expect(keys).not.toContain('availability');
    expect(keys).not.toContain('availableFrom');
    expect(keys).not.toContain('unitPrice');
  });

  it('重要項目（勤務地・勤務形態）は未登録でも「未設定」で残す', () => {
    const grid = engineerBasicGrid(view({ prefecture: null, remoteMode: null }), OWNERSHIP);
    expect(grid.right.map((row) => [row.key, row.value])).toEqual([
      ['prefecture', UNSET],
      ['remoteMode', UNSET],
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

describe('右カラム: スキル分類と実務経験サマリ', () => {
  const skills = [
    { skillId: 'k1', name: 'AWS', yearsOfExperience: 3, level: null, category: 'CLOUD' },
    { skillId: 'k2', name: 'Java', yearsOfExperience: 5.9, level: null, category: 'LANGUAGE' },
    { skillId: 'k3', name: 'Git', yearsOfExperience: 0.5, level: null, category: 'TOOL' },
  ];

  it('辞書のカテゴリ順に分類し、辞書外は最後', () => {
    const groups = engineerSkillGroups(skills, [{ label: 'COBOL', yearsOfExperience: 2 }]);
    expect(groups.map((group) => group.key)).toEqual(['LANGUAGE', 'CLOUD', 'TOOL', 'free']);
    expect(groups[3]?.names).toEqual(['COBOL']);
  });

  it('🔴 年数は長い順・切り捨て。1 年未満は出さない', () => {
    const rows = engineerExperienceSummary(skills, [{ label: 'COBOL', yearsOfExperience: 2 }]);
    expect(rows.map((row) => [row.name, row.years])).toEqual([
      ['Java', `5 ${t('engineers.detail.years.unit')}`],
      ['AWS', `3 ${t('engineers.detail.years.unit')}`],
      ['COBOL', `2 ${t('engineers.detail.years.unit')}`],
    ]);
  });

  it('🔴 年数が 1 件も無ければ空（セクションごと出さない）', () => {
    expect(engineerExperienceSummary([], [])).toEqual([]);
  });
});

describe('右カラム: スキルシートと活動履歴', () => {
  it('形式のラベル・サイズ・日付・検査状態', () => {
    const [item] = engineerSkillSheetItems([sheet()], jstDay);
    expect(item).toMatchObject({ format: 'PDF', title: 'スキルシート v3', size: '1.2 MB', uploadedOn: '2026/11/20', isLatest: true, scanLabel: t('skillSheets.scanStatus.CLEAN') });
    expect(formatFileSize(2048)).toBe('2 KB');
  });

  it('提案・スキルシート・更新・登録を新しい順に並べる', () => {
    const items = engineerActivityItems({
      proposals: [{ id: 'p1', href: '/proposals/p1', project: '案件A', stateLabel: '送信済み', createdOn: '2026-11-20' }],
      skillSheets: [sheet({ uploadedAt: '2026-11-15T00:00:00.000Z' })],
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-11-18T00:00:00.000Z',
      toJstDay: jstDay,
    });
    expect(items.map((item) => item.kind)).toEqual(['PROPOSAL', 'UPDATED', 'SKILL_SHEET', 'REGISTERED']);
    expect(items[0]?.text).toBe('案件A に提案（送信済み）');
    expect(items[0]?.href).toBe('/proposals/p1');
  });

  it('🔴 登録直後（更新日時 ≒ 登録日時）は「更新」を出さない', () => {
    const items = engineerActivityItems({
      proposals: [],
      skillSheets: [],
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-01T00:00:00.500Z',
      toJstDay: jstDay,
    });
    expect(items.map((item) => item.kind)).toEqual(['REGISTERED']);
  });
});
