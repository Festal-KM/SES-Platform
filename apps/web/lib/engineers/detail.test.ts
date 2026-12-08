// apps/web/lib/engineers/detail.test.ts
// `S-006`（エンジニア詳細）の表示値の組み立て（docs/04 §S-006）。T-05-02。
//
// 🔴 ここで固定するのは「判断材料を落とさないこと」である（`CLAUDE.md` §13.3 /
//    `docs/01` §1.2-2）: 片側だけの単価レンジを `—` に畳まない、未設定と 0 を混同しない、
//    値集合の外の値で画面を落とさない。
// 🔴 **`BR-52` / `F-008 AC-1`**: 基本情報の行に連絡先・本籍・家族構成・健康情報・信条にあたる
//    項目が 1 つも現れないことも、ここで固定する（型に無いだけでなく、出力にも無い）。
import { describe, expect, it } from 'vitest';
import { t } from '@ses/i18n';
import {
  engineerBasicRows,
  engineerDetailCareerRows,
  engineerDetailPrimaryAction,
  engineerDetailSkillRows,
  engineerHeadlineRows,
  formatCareerPeriod,
  formatUnitPriceRange,
  formatYears,
} from './detail';
import type { EngineerDetailView } from './service';

const NONE = t('engineers.detail.valueNone');

function view(overrides: Partial<EngineerDetailView> = {}): EngineerDetailView {
  return {
    id: '01930000-0000-7000-8000-0000000000e1',
    displayName: '架空 太郎',
    ownership: 'HOST',
    availability: 'WORKING',
    availableFrom: '2026-10-01',
    unitPriceMin: 650000,
    unitPriceMax: 750000,
    prefecture: '13',
    remoteMode: 'PARTIAL_REMOTE',
    preferenceNote: '長期案件を希望',
    skills: [],
    careers: [],
    ...overrides,
  };
}

// 🔴 `formatThousands` そのものの検証は `lib/format/number.test.ts` へ移した（T-06-02。
//    案件詳細も同じ書式を使うようになったため）。ここに残すのは**人材の語彙で束ねた結果**である。
describe('formatUnitPriceRange（🔴 片側だけの登録を畳まない。語は engineers.* から引く）', () => {
  it('両端がある', () => {
    expect(formatUnitPriceRange(650000, 750000)).toBe(`650,000〜750,000 ${t('engineers.unitPrice.unit')}`);
  });

  it('下限だけ', () => {
    expect(formatUnitPriceRange(600000, null)).toBe(
      `600,000 ${t('engineers.detail.unitPrice.orMore')}`,
    );
  });

  it('上限だけ', () => {
    expect(formatUnitPriceRange(null, 700000)).toBe(
      `700,000 ${t('engineers.detail.unitPrice.orLess')}`,
    );
  });

  it('未設定は `—`', () => {
    expect(formatUnitPriceRange(null, null)).toBe(NONE);
  });

  it('🔴 0 を未設定として畳まない（無償の合意も情報である）', () => {
    expect(formatUnitPriceRange(0, 0)).toBe(`0〜0 ${t('engineers.unitPrice.unit')}`);
  });
});

describe('engineerHeadlineRows（🔴 折りたたみの外に出す 3 値。CLAUDE.md §13.3）', () => {
  it('稼働状況・稼働可能時期・単価レンジの順で 3 行', () => {
    const rows = engineerHeadlineRows(view());
    expect(rows.map((row) => row.key)).toEqual(['availability', 'availableFrom', 'unitPrice']);
    expect(rows[0]?.value).toBe(t('engineers.availability.WORKING'));
    expect(rows[1]?.value).toBe('2026-10-01');
  });

  it('稼働可能時期が未設定なら `—`（空欄にしない）', () => {
    expect(engineerHeadlineRows(view({ availableFrom: null }))[1]?.value).toBe(NONE);
  });
});

describe('engineerBasicRows', () => {
  it('所属区分は引数（ctx 由来）の表示をそのまま使う', () => {
    const rows = engineerBasicRows(view({ ownership: 'HOST' }), t('engineers.ownership.partner'));
    expect(rows[0]?.key).toBe('ownership');
    expect(rows[0]?.value).toBe(t('engineers.ownership.partner'));
  });

  it('勤務地・リモート・希望条件が出る', () => {
    const rows = engineerBasicRows(view(), t('engineers.ownership.host'));
    const byKey = new Map(rows.map((row) => [row.key, row.value]));
    expect(byKey.get('prefecture')).toBe(t('prefecture.13'));
    // ✅ 2026-12-02: 希望勤務形態の語（回数が無ければ「週○回まで出社可能」）。
    expect(byKey.get('remoteMode')).toBe(t('engineers.workStyle.PARTIAL_REMOTE'));
    expect(engineerBasicRows(view({ officeDaysPerWeek: 3 }), t('engineers.ownership.host')).find((row) => row.key === 'remoteMode')?.value).toBe('週3回まで出社可能');
    expect(byKey.get('preferenceNote')).toBe('長期案件を希望');
  });

  it('未設定の項目は `—`（空文字の希望条件も含む）', () => {
    const rows = engineerBasicRows(
      view({ prefecture: null, remoteMode: null, preferenceNote: '' }),
      t('engineers.ownership.host'),
    );
    const byKey = new Map(rows.map((row) => [row.key, row.value]));
    expect(byKey.get('prefecture')).toBe(NONE);
    expect(byKey.get('remoteMode')).toBe(NONE);
    expect(byKey.get('preferenceNote')).toBe(NONE);
  });

  it('🔴 BR-52: 連絡先・本籍・家族構成・健康情報・信条にあたる行が 1 つも無い', () => {
    const rows = engineerBasicRows(view(), t('engineers.ownership.host'));
    expect(rows.map((row) => row.key)).toEqual([
      'ownership',
      'availability',
      'availableFrom',
      'unitPrice',
      'prefecture',
      'residencePrefecture', // ✅ 2026-12-02: 在住（都道府県）
      'nearestStation', // ✅ 2026-12-03: 最寄り駅（宮田の指示。通勤の判断に使う）
      'remoteMode',
      'preferenceNote',
      'careerSummary', // ✅ 2026-12-02
      'initials', // ✅ 2026-12-02
      'gender', // ✅ 2026-12-02
      'publicMemo', // ✅ 2026-12-02
      'internalMemo', // ✅ 2026-12-02
    ]);
  });

  it('✅ 2026-12-02: 公開メモ・内部メモを出す（未設定・空文字は `—`）', () => {
    const rows = engineerBasicRows(view({ publicMemo: '提案可\n長期歓迎', internalMemo: '社内のみ' }), t('engineers.ownership.host'));
    const byKey = new Map(rows.map((row) => [row.key, row]));
    expect(byKey.get('publicMemo')?.label).toBe('公開メモ');
    expect(byKey.get('publicMemo')?.value).toBe('提案可\n長期歓迎');
    expect(byKey.get('internalMemo')?.label).toBe('内部メモ');
    expect(byKey.get('internalMemo')?.value).toBe('社内のみ');
    const empty = new Map(engineerBasicRows(view({ publicMemo: '', internalMemo: null }), t('engineers.ownership.host')).map((row) => [row.key, row.value]));
    expect(empty.get('publicMemo')).toBe(NONE);
    expect(empty.get('internalMemo')).toBe(NONE);
  });

  it('✅ 2026-12-02: 経歴サマリを出す（未設定・空文字は `—`）', () => {
    const rows = new Map(engineerBasicRows(view({ careerSummary: '要件定義から参画\n設計が得意' }), t('engineers.ownership.host')).map((row) => [row.key, row]));
    expect(rows.get('careerSummary')?.label).toBe('経歴サマリ');
    expect(rows.get('careerSummary')?.value).toBe('要件定義から参画\n設計が得意');
    const empty = new Map(engineerBasicRows(view({ careerSummary: '' }), t('engineers.ownership.host')).map((row) => [row.key, row.value]));
    expect(empty.get('careerSummary')).toBe(NONE);
  });

  it('✅ 2026-12-02: イニシャル・性別を出す（未設定は `—`）', () => {
    const rows = new Map(engineerBasicRows(view({ initials: 'Y.Y', gender: 'FEMALE' }), t('engineers.ownership.host')).map((row) => [row.key, row]));
    expect(rows.get('initials')?.label).toBe('イニシャル');
    expect(rows.get('initials')?.value).toBe('Y.Y');
    expect(rows.get('gender')?.label).toBe('性別');
    expect(rows.get('gender')?.value).toBe('女性');
    const empty = new Map(engineerBasicRows(view({ initials: null, gender: null }), t('engineers.ownership.host')).map((row) => [row.key, row.value]));
    expect(empty.get('initials')).toBe(NONE);
    expect(empty.get('gender')).toBe(NONE);
  });
});

describe('engineerDetailSkillRows', () => {
  it('スキル別の経験年数とレベルを出す', () => {
    const rows = engineerDetailSkillRows([
      { skillId: 's1', name: 'Java', yearsOfExperience: 8, level: 4 },
      { skillId: 's2', name: 'AWS', yearsOfExperience: 2.5, level: null },
    ]);

    expect(rows[0]).toEqual({
      skillId: 's1',
      name: 'Java',
      years: formatYears(8),
      level: t('engineers.skills.level.4'),
    });
    // レベル未設定は「未設定」（`—` とは書き分ける。登録されていないことが分かる語にする）。
    expect(rows[1]?.years).toBe(`2 ${t('engineers.detail.years.unit')}`);
    expect(rows[1]?.level).toBe(t('engineers.skills.level.unset'));
  });

  it('🔴 値集合の外のレベル（DB 直更新など）で落ちない', () => {
    const rows = engineerDetailSkillRows([
      { skillId: 's3', name: 'Go', yearsOfExperience: 1, level: 9 },
    ]);
    expect(rows[0]?.level).toBe(NONE);
  });

  it('スキルが無ければ空配列（呼び出し側が空状態を出す）', () => {
    expect(engineerDetailSkillRows([])).toEqual([]);
  });
});

// 🔴 T-09-12: 経歴表（docs/04 §S-006 セクション 8）。並びは応答の配列順そのもの（ソートし直さない）。
describe('engineerDetailCareerRows / formatCareerPeriod', () => {
  it('🔴 終了年月が null の行は「継続中」（`—` ではない。未入力と語を分ける）', () => {
    expect(formatCareerPeriod('2024-04', null)).toBe(`2024-04〜${t('engineers.careers.ongoing')}`);
    expect(formatCareerPeriod('2021-01', '2024-03')).toBe('2021-01〜2024-03');
  });

  it('🔴 応答の配列順をそのまま保つ（並び替えない）', () => {
    const rows = engineerDetailCareerRows([
      {
        id: 'c-old',
        periodFrom: '2019-01',
        periodTo: '2019-12',
        role: 'PG',
        description: 'x',
        technologies: 'Java',
        source: 'MANUAL',
        skillSheetExtractionId: null,
      },
      {
        id: 'c-new',
        periodFrom: '2024-04',
        periodTo: null,
        role: 'PL',
        description: 'y',
        technologies: '',
        source: 'EXTRACTED',
        skillSheetExtractionId: 'ext-1',
      },
    ]);
    expect(rows.map((row) => row.id)).toEqual(['c-old', 'c-new']);
    expect(rows[0]?.source).toBe(t('engineers.careers.source.MANUAL'));
    expect(rows[1]?.source).toBe(t('engineers.careers.source.EXTRACTED'));
    // 使用技術が空の行は `—`（空欄にしない）。
    expect(rows[1]?.technologies).toBe(NONE);
    expect(rows[1]?.period).toBe(`2024-04〜${t('engineers.careers.ongoing')}`);
  });

  it('0 行は空配列（呼び出し側が「登録されていません」を出す。警告色にしない）', () => {
    expect(engineerDetailCareerRows([])).toEqual([]);
  });
});

// ============================================================================
// 🔴 SP-22 段④: 帯（`PageHeader`）の primary
// ============================================================================
describe('🔴 SP-22 段④: `engineerDetailPrimaryAction`（docs/04 §S-006 / §S-007 権限差分）', () => {
  const ENGINEER = '01930000-0000-7000-8000-0000000000e1';

  it('編集できるロールには `S-007` への `ACTION` を返す', () => {
    expect(engineerDetailPrimaryAction(true, ENGINEER)).toEqual({
      labelKey: 'engineers.detail.edit',
      href: `/engineers/${ENGINEER}/edit`,
      kind: 'ACTION',
    });
  });

  it('🔴 `VIEWER` には `null` を返す（押しても戻されるだけの導線を描かない）', () => {
    expect(engineerDetailPrimaryAction(false, ENGINEER)).toBeNull();
  });

  it('🔴 `この人で提案を作る` を primary にしていない（`/proposals/new` は案件も必須）', () => {
    expect(engineerDetailPrimaryAction(true, ENGINEER)?.href).not.toContain('/proposals/new');
  });
});
