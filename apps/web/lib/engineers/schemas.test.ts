// apps/web/lib/engineers/schemas.test.ts
// docs/05 §6.4 #16（`F-008` / `S-007`）の境界検証を固定する。T-05-01。
//
// 🔴 ここで見るのは「入口で何を受け取らないか」である（`F-008 AC-1` / `AC-2`）。
//    「その入口が実際に境界を守っていること」（＝ 入力で他社を指定しても所有パートナーが
//    変わらないこと）は `tests/isolation/engineers.test.ts`（DB + RLS + トリガ付き）が見る。
//    両方が要る —— スキーマだけでは DB 側の担保を、DB だけでは「そもそも受け取らない」ことを
//    証明できない。
import { describe, expect, expectTypeOf, it } from 'vitest';
import { ISOLATION_KEYS } from '../api/isolation-keys';
import { ENGINEER_GENDERS } from '@ses/db';
import { ENGINEER_GENDER_OPTIONS } from './labels';
import {
  createEngineerBodySchema,
  ENGINEER_MEMO_MAX_LENGTH,
  engineerListQuerySchema,
  engineerParamsSchema,
  engineerSkillInputSchema,
  updateEngineerBodySchema,
  type CreateEngineerBody,
  engineerSkillYearsFilter,
} from './schemas';

const SCHEMAS = {
  createEngineerBodySchema,
  updateEngineerBodySchema,
  engineerParamsSchema,
  engineerListQuerySchema,
} as const;

const SKILL_ID = '01930000-0000-7000-8000-0000000000e1';

describe('🔴 どのスキーマも分離キーを持たない（F-008 AC-2 / CLAUDE.md §3.1）', () => {
  it.each(Object.entries(SCHEMAS))('%s の shape に分離キーが 1 つも無い', (_label, schema) => {
    const keys = Object.keys(schema.shape);
    for (const forbidden of ISOLATION_KEYS) {
      expect(keys).not.toContain(forbidden);
    }
  });

  it('🔴 `ownerPartnerCompanyId` を body に混ぜても strip され、結果が変わらない', () => {
    const clean = createEngineerBodySchema.parse({ displayName: '架空 太郎' });
    const polluted = createEngineerBodySchema.parse({
      displayName: '架空 太郎',
      ownerPartnerCompanyId: '01930000-0000-7000-8000-0000000000c2',
      owner_partner_company_id: '01930000-0000-7000-8000-0000000000c2',
      tenantId: '01930000-0000-7000-8000-0000000000a2',
      partnerCompanyId: '01930000-0000-7000-8000-0000000000c2',
    });
    expect(polluted).toEqual(clean);
    expect(polluted).not.toHaveProperty('ownerPartnerCompanyId');
  });

  it('🔴 PATCH でも同じ（更新経路から所有パートナーを触れない）', () => {
    const parsed = updateEngineerBodySchema.parse({
      displayName: '架空 花子',
      ownerPartnerCompanyId: '01930000-0000-7000-8000-0000000000c2',
    });
    expect(parsed).toEqual({ displayName: '架空 花子' });
  });

  it('型の上でも分離キーを持てない（`AssertNoIsolationKeys` の空振り防止）', () => {
    expectTypeOf<CreateEngineerBody>().not.toBeNever();
    expectTypeOf<CreateEngineerBody>().not.toHaveProperty('ownerPartnerCompanyId');
  });
});

/**
 * 🔴 `F-008 AC-1` / `BR-52`: 本籍・家族構成・健康情報・信条にあたる入力項目が
 *    **既定の入力項目としても存在しない**。キー名で機械的に照合する。
 *    `birthDate`（生年月日）も本タスクの入力には含めない（`docs/04` §S-007 に欄が無い）。
 */
const FORBIDDEN_INPUT_KEYS = [
  'domicile',
  'registeredDomicile',
  'honseki',
  'family',
  'familyStructure',
  'maritalStatus',
  'dependents',
  'health',
  'healthCondition',
  'medicalHistory',
  'disability',
  'creed',
  'religion',
  'politics',
  'nationality',
  // ⚠️ 2026-12-02: `gender` は宮田の指示で入力項目になった（コピペ用サマリの【氏名】だけに使う。
  //    BR-52 / F-008 AC-1 の例外として docs/01・docs/02 に注記。人間の確認待ち）。
  'birthDate',
  'birthday',
] as const;

describe('🔴 F-008 AC-1 / BR-52: 営業判断に不要な項目を入力欄として持たない', () => {
  it.each(Object.entries(SCHEMAS))('%s の shape に禁止キーが 1 つも無い', (_label, schema) => {
    const keys = Object.keys(schema.shape);
    for (const forbidden of FORBIDDEN_INPUT_KEYS) {
      expect(keys).not.toContain(forbidden);
    }
  });

  it('🔴 混入させても strip される（受け取らないことが構造で担保されている）', () => {
    const parsed = createEngineerBodySchema.parse({
      displayName: '架空 太郎',
      birthDate: '1990-01-01',
      healthCondition: '良好',
      familyStructure: '既婚',
    });
    expect(parsed).not.toHaveProperty('birthDate');
    expect(parsed).not.toHaveProperty('healthCondition');
    expect(parsed).not.toHaveProperty('familyStructure');
  });

  it('入力できる項目は BR-52 の範囲だけである（一覧そのものを固定する）', () => {
    expect(Object.keys(createEngineerBodySchema.shape).sort()).toEqual(
      [
        'availability',
        'availableFrom',
        'careers', // T-09-12（`F-008 AC-5`。`BR-52` の収集範囲に含まれる項目）
        'contactEmail',
        'careerSummary', // ✅ 2026-12-02: 経歴サマリ
        'contactPhone',
        'displayName',
        'employmentType', // ✅ 2026-12-02: 所属区分（自社プロパー / 自社フリーランス）
        'desiredUnitPrice', // ✅ 2026-12-04: 本人希望単価（フリーランスだけ。社内だけの値）
        'affiliationKind', // ✅ 2026-12-04: 所属（自社 / BP。暫定: Issue #254）
        'affiliationLabel', // ✅ 2026-12-04: 所属企業名（BP だけ。暫定: Issue #254）
        'commercialTier', // ✅ 2026-12-04: 商流（何社先。BP だけ。暫定: Issue #254）
        'gender', // ✅ 2026-12-02: 性別（コピペ用サマリの【氏名】だけ）
        'initials', // ✅ 2026-12-02: イニシャル（同上）
        'internalMemo', // ✅ 2026-12-02: 内部メモ
        'newSkillLabels',
        'preferenceNote',
        'publicMemo', // ✅ 2026-12-02: 公開メモ
        'prefecture',
        'officeDaysPerWeek', // ✅ 2026-12-02: 週○回まで出社可能の回数
        'remoteMode',
        'residencePrefecture',
        'nearestStation', // ✅ 2026-12-03: 最寄り駅（宮田の指示。通勤の判断に使う）
        'freeSkills', // ✅ 2026-12-03: 辞書に無いスキル（名前と経験年数。宮田の指示）
        'careerSummaryAiRunId', // ✅ 2026-12-03: 項目ではなく「AIで生成」の実行記録の ID（出所の引き継ぎ用。人材の値として保存しない）
        'skills',
        'unitPriceMax',
        'unitPriceMin',
        'utilizationRate',
      ].sort(),
    );
  });
});

describe('createEngineerBodySchema（#16 POST）', () => {
  it('氏名だけで登録でき、既定値が入る（`docs/04` §S-007「新規は空フォーム（既定値入り）」）', () => {
    expect(createEngineerBodySchema.parse({ displayName: ' 架空 太郎 ' })).toEqual({
      displayName: '架空 太郎',
      availability: 'WORKING',
      availableFrom: null,
      unitPriceMin: null,
      unitPriceMax: null,
      prefecture: null,
      remoteMode: null,
      preferenceNote: null,
      publicMemo: null,
      internalMemo: null,
      careerSummary: null,
      initials: null,
      gender: null,
      contactEmail: null,
      contactPhone: null,
      skills: [],
      newSkillLabels: [],
      // 🔴 T-09-12: 0 行は正常（`F-008 AC-5`）。経歴が無いことを理由に登録を拒まない。
      careers: [],
    });
  });

  it('氏名は必須（空文字は 400）', () => {
    expect(createEngineerBodySchema.safeParse({}).success).toBe(false);
    expect(createEngineerBodySchema.safeParse({ displayName: '   ' }).success).toBe(false);
  });

  it('稼働状況・リモート可否・都道府県は値集合に縛られる', () => {
    expect(
      createEngineerBodySchema.safeParse({ displayName: 'a', availability: 'RETIRED' }).success,
    ).toBe(false);
    expect(
      createEngineerBodySchema.safeParse({ displayName: 'a', remoteMode: 'HYBRID' }).success,
    ).toBe(false);
    expect(
      createEngineerBodySchema.safeParse({ displayName: 'a', prefecture: '99' }).success,
    ).toBe(false);
    expect(
      createEngineerBodySchema.safeParse({ displayName: 'a', prefecture: '13' }).success,
    ).toBe(true);
  });

  it('稼働可能時期は `YYYY-MM-DD`（日時を受け取らない）', () => {
    expect(
      createEngineerBodySchema.safeParse({ displayName: 'a', availableFrom: '2026-10-01' }).success,
    ).toBe(true);
    expect(
      createEngineerBodySchema.safeParse({
        displayName: 'a',
        availableFrom: '2026-10-01T00:00:00Z',
      }).success,
    ).toBe(false);
  });

  it('連絡先は形式を検証する（必要最小限であることは項目数で担保する）', () => {
    expect(
      createEngineerBodySchema.safeParse({ displayName: 'a', contactEmail: 'not-an-email' }).success,
    ).toBe(false);
    expect(
      createEngineerBodySchema.parse({ displayName: 'a', contactEmail: ' Foo@Example.TEST ' })
        .contactEmail,
    ).toBe('foo@example.test');
    expect(
      createEngineerBodySchema.safeParse({ displayName: 'a', contactPhone: '03-1234-5678' }).success,
    ).toBe(true);
    expect(
      createEngineerBodySchema.safeParse({ displayName: 'a', contactPhone: '内線あり' }).success,
    ).toBe(false);
  });
});

describe('🔴 F-010 AC-2: スキルは辞書の ID でしか指定できない', () => {
  it('`skillId` は UUID（名前でスキルを作れる経路が入口に無い）', () => {
    expect(
      engineerSkillInputSchema.safeParse({ skillId: SKILL_ID, yearsOfExperience: 3, level: null })
        .success,
    ).toBe(true);
    expect(
      engineerSkillInputSchema.safeParse({ skillId: 'Java', yearsOfExperience: 3, level: null })
        .success,
    ).toBe(false);
  });

  it('スキル 1 件の shape は skillId / yearsOfExperience / level だけ（名前を受け取らない）', () => {
    expect(Object.keys(engineerSkillInputSchema.shape).sort()).toEqual([
      'level',
      'skillId',
      'yearsOfExperience',
    ]);
  });

  it('レベルは 1..5 または null', () => {
    for (const level of [1, 2, 3, 4, 5]) {
      expect(
        engineerSkillInputSchema.safeParse({ skillId: SKILL_ID, yearsOfExperience: 1, level })
          .success,
      ).toBe(true);
    }
    expect(
      engineerSkillInputSchema.safeParse({ skillId: SKILL_ID, yearsOfExperience: 1, level: 0 })
        .success,
    ).toBe(false);
    expect(
      engineerSkillInputSchema.safeParse({ skillId: SKILL_ID, yearsOfExperience: 1, level: 6 })
        .success,
    ).toBe(false);
  });

  it('新語候補は文字列の配列（辞書への追加ではない）', () => {
    expect(
      createEngineerBodySchema.parse({ displayName: 'a', newSkillLabels: [' Java8 ', 'JavaSE'] })
        .newSkillLabels,
    ).toEqual(['Java8', 'JavaSE']);
    expect(
      createEngineerBodySchema.safeParse({ displayName: 'a', newSkillLabels: [''] }).success,
    ).toBe(false);
  });
});

describe('updateEngineerBodySchema（#16 PATCH）', () => {
  it('🔴 未指定 = 変更しない（空オブジェクトが通る）', () => {
    expect(updateEngineerBodySchema.parse({})).toEqual({});
  });

  it('`null` 指定は「値を消す」として通る（未指定と区別する）', () => {
    expect(updateEngineerBodySchema.parse({ contactEmail: null })).toEqual({ contactEmail: null });
  });

  it('制約は POST と同じ（片方だけ緩まない）', () => {
    expect(updateEngineerBodySchema.safeParse({ prefecture: '99' }).success).toBe(false);
    expect(updateEngineerBodySchema.safeParse({ displayName: '' }).success).toBe(false);
  });

  it('✅ 2026-12-02: 公開メモ・内部メモは前後の空白を落とし、2000 文字まで（改行は保つ）', () => {
    expect(updateEngineerBodySchema.parse({ publicMemo: '  1 行目\n2 行目  ', internalMemo: null })).toEqual({
      publicMemo: '1 行目\n2 行目',
      internalMemo: null,
    });
    expect(updateEngineerBodySchema.safeParse({ publicMemo: 'あ'.repeat(ENGINEER_MEMO_MAX_LENGTH) }).success).toBe(true);
    expect(updateEngineerBodySchema.safeParse({ publicMemo: 'あ'.repeat(ENGINEER_MEMO_MAX_LENGTH + 1) }).success).toBe(false);
    expect(createEngineerBodySchema.safeParse({ displayName: 'a', internalMemo: 'あ'.repeat(ENGINEER_MEMO_MAX_LENGTH + 1) }).success).toBe(false);
  });

  it('✅ 2026-12-02: 経歴サマリは前後の空白を落とし、2000 文字まで（改行は保つ）', () => {
    expect(updateEngineerBodySchema.parse({ careerSummary: '  要件定義から\n設計まで  ' })).toEqual({ careerSummary: '要件定義から\n設計まで' });
    expect(updateEngineerBodySchema.parse({ careerSummary: null })).toEqual({ careerSummary: null });
    expect(updateEngineerBodySchema.safeParse({ careerSummary: 'あ'.repeat(ENGINEER_MEMO_MAX_LENGTH) }).success).toBe(true);
    expect(updateEngineerBodySchema.safeParse({ careerSummary: 'あ'.repeat(ENGINEER_MEMO_MAX_LENGTH + 1) }).success).toBe(false);
    expect(createEngineerBodySchema.parse({ displayName: 'a' }).careerSummary).toBeNull();
  });

  it('✅ 2026-12-02: イニシャルは前後の空白を落として大文字に揃え、頭文字だけ（1 文字ずつ、最大 4 文字）', () => {
    expect(updateEngineerBodySchema.parse({ initials: ' y.y ' })).toEqual({ initials: 'Y.Y' });
    expect(updateEngineerBodySchema.parse({ initials: 'k s' })).toEqual({ initials: 'K S' });
    expect(updateEngineerBodySchema.parse({ initials: null })).toEqual({ initials: null });
    for (const ok of ['Y.Y', 'Y.Y.', 'K S', 'Y. Y', 'A.B.C.D', 'Y']) {
      expect(updateEngineerBodySchema.safeParse({ initials: ok }).success, ok).toBe(true);
    }
    // 🔴 名字そのもの（社外へ貼る【氏名】行に載ってしまう）は受け付けない。
    for (const bad of ['YAMADA', 'SATO', 'YY', 'ITO', 'ITO YUKI', 'SUZUKI K', 'ABCDE.FGHI', 'A.B.C.D.E', '山田', 'Y-Y', 'Y,Y', '', '   ', 'Y.Y1', 'Y  Y']) {
      expect(updateEngineerBodySchema.safeParse({ initials: bad }).success, bad).toBe(false);
    }
  });

  it('✅ 2026-12-02: 性別は MALE / FEMALE / OTHER / null だけ（選択肢の並びは DB の値集合と同じ）', () => {
    for (const gender of ['MALE', 'FEMALE', 'OTHER', null]) {
      expect(updateEngineerBodySchema.parse({ gender })).toEqual({ gender });
    }
    expect(updateEngineerBodySchema.safeParse({ gender: 'male' }).success).toBe(false);
    expect(updateEngineerBodySchema.safeParse({ gender: '' }).success).toBe(false);
    expect(createEngineerBodySchema.parse({ displayName: 'a' }).gender).toBeNull();
    expect(ENGINEER_GENDER_OPTIONS).toEqual(ENGINEER_GENDERS);
  });
});

describe('engineerParamsSchema', () => {
  it('id は UUID（対象の指定であって実行者のスコープではない）', () => {
    expect(engineerParamsSchema.safeParse({ id: SKILL_ID }).success).toBe(true);
    expect(engineerParamsSchema.safeParse({ id: 'not-uuid' }).success).toBe(false);
  });
});

// ============================================================================
// `GET /api/engineers`（#15）の query（`F-009` / `S-005`）。T-06-04。
// ============================================================================

describe('engineerListQuerySchema（#15 の検索条件）', () => {
  const SKILL_A = '01930000-0000-7000-8000-0000000000a1';
  const SKILL_B = '01930000-0000-7000-8000-0000000000a2';

  it('🔴 絞り込みチェックボックス 2 種の既定はオフである（`F-009 AC-5` / `docs/02` A-03）', () => {
    const parsed = engineerListQuerySchema.parse({});
    expect(parsed.onlyInTime).toBe(false);
    expect(parsed.onlyCommutable).toBe(false);
  });

  it('チェックボックスはブラウザが送る値でオンになる', () => {
    expect(engineerListQuerySchema.parse({ onlyInTime: 'on' }).onlyInTime).toBe(true);
    expect(engineerListQuerySchema.parse({ onlyCommutable: '1' }).onlyCommutable).toBe(true);
  });

  it('🔴 未知の値・空文字はオフに倒す（400 にしない ＝ 候補が消える側へ倒さない）', () => {
    expect(engineerListQuerySchema.parse({ onlyInTime: '' }).onlyInTime).toBe(false);
    expect(engineerListQuerySchema.parse({ onlyInTime: 'yes' }).onlyInTime).toBe(false);
  });

  it('🔴 条件を 1 つも入れずに送信された空文字の束が 400 にならない（素の GET フォーム）', () => {
    const parsed = engineerListQuerySchema.safeParse({
      q: '',
      skills: '',
      skillMode: '',
      yearsMin: '',
      priceMin: '',
      priceMax: '',
      availableBy: '',
      prefecture: '',
      remote: '',
      availability: '',
    });
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.yearsMin).toBeUndefined();
    // 🔴 `Number('')` は 0 なので、畳まないと「経験年数 0 年以上」が指定されたことになる。
    expect(parsed.success && parsed.data.priceMin).toBeUndefined();
    expect(parsed.success && parsed.data.skills).toBeUndefined();
    // 未指定でも組み合わせの既定は決まっている。
    expect(parsed.success && parsed.data.skillMode).toBe('AND');
  });

  it('スキルは 1 件でも複数でも配列になる（`searchParamsToObject` の形の差を吸収する）', () => {
    expect(engineerListQuerySchema.parse({ skills: SKILL_A }).skills).toEqual([SKILL_A]);
    expect(engineerListQuerySchema.parse({ skills: [SKILL_A, SKILL_B] }).skills).toEqual([
      SKILL_A,
      SKILL_B,
    ]);
  });

  it('スキルは辞書の ID（UUID）でなければ 400', () => {
    expect(engineerListQuerySchema.safeParse({ skills: ['Java'] }).success).toBe(false);
  });

  it('値集合の外の値は 400（黙って無視しない）', () => {
    expect(engineerListQuerySchema.safeParse({ prefecture: '99' }).success).toBe(false);
    expect(engineerListQuerySchema.safeParse({ remote: 'HYBRID' }).success).toBe(false);
    expect(engineerListQuerySchema.safeParse({ availability: 'BUSY' }).success).toBe(false);
    expect(engineerListQuerySchema.safeParse({ skillMode: 'NOT' }).success).toBe(false);
    expect(engineerListQuerySchema.safeParse({ availableBy: '2026-13-01' }).success).toBe(false);
  });

  it('数値の条件は文字列から変換される（クエリ文字列は常に文字列で届く）', () => {
    const parsed = engineerListQuerySchema.parse({
      yearsMin: '5.5',
      priceMin: '600000',
      priceMax: '800000',
    });
    expect(parsed.yearsMin).toBe(5); // ✅ 2026-12-02: 経験年数は 1 年単位（端数は切り捨て）。
    expect(parsed.priceMin).toBe(600_000);
    expect(parsed.priceMax).toBe(800_000);
  });

  it('🔴 `ownership` を受け取らない（C3 により母集団の所属区分は ctx と必ず一致する）', () => {
    expect(Object.keys(engineerListQuerySchema.shape)).not.toContain('ownership');
    // strip されるだけで 400 にはしない（未知キーの有無で応答を変えない）。
    expect(engineerListQuerySchema.safeParse({ ownership: 'PARTNER' }).success).toBe(true);
  });

  it('🔴 `cursor` は UUID（Prisma の `cursor: { id }` に届かせない）', () => {
    expect(engineerListQuerySchema.safeParse({ cursor: 'not-a-uuid' }).success).toBe(false);
  });
});

// 🔴 T-09-12: 経験内容と従事期間（`CareerRowInput`。docs/05 §6.4 / `F-008 AC-5`）。
describe('careers[]（T-09-12）', () => {
  const row = {
    periodFrom: '2024-04',
    periodTo: null,
    role: 'PL',
    description: '架空の基幹刷新',
    technologies: 'TypeScript',
  };

  it('1 行 = 期間 / 役割 / 業務内容 / 使用技術。終了年月 null = 継続中', () => {
    const parsed = createEngineerBodySchema.parse({ displayName: 'a', careers: [row] });
    expect(parsed.careers).toEqual([row]);
  });

  it('🔴 期間は YYYY-MM だけを受け付ける（日付・空文字・月 13 は 400）', () => {
    for (const periodFrom of ['2024-04-01', '', '2024-13', '2024/04', '24-04']) {
      expect(
        createEngineerBodySchema.safeParse({ displayName: 'a', careers: [{ ...row, periodFrom }] }).success,
        `periodFrom=${JSON.stringify(periodFrom)}`,
      ).toBe(false);
    }
    // 🔴 終了年月の空文字は「継続中」ではない（null で表す。docs/05 §3.4.1）。
    expect(
      createEngineerBodySchema.safeParse({ displayName: 'a', careers: [{ ...row, periodTo: '' }] }).success,
    ).toBe(false);
    expect(
      createEngineerBodySchema.safeParse({ displayName: 'a', careers: [{ ...row, periodTo: '2024-12' }] })
        .success,
    ).toBe(true);
  });

  it('役割・業務内容は必須、使用技術は空でよい', () => {
    expect(
      createEngineerBodySchema.safeParse({ displayName: 'a', careers: [{ ...row, role: '  ' }] }).success,
    ).toBe(false);
    expect(
      createEngineerBodySchema.safeParse({ displayName: 'a', careers: [{ ...row, description: '' }] })
        .success,
    ).toBe(false);
    expect(
      createEngineerBodySchema.safeParse({ displayName: 'a', careers: [{ ...row, technologies: '' }] })
        .success,
    ).toBe(true);
  });

  it('id は既存行の UUID だけ（形式違いは 400）', () => {
    expect(
      createEngineerBodySchema.safeParse({ displayName: 'a', careers: [{ ...row, id: 'not-uuid' }] }).success,
    ).toBe(false);
    expect(
      createEngineerBodySchema.safeParse({
        displayName: 'a',
        careers: [{ ...row, id: '01930000-0000-7000-8000-0000000000c1' }],
      }).success,
    ).toBe(true);
  });

  it('🔴 source / skillSheetExtractionId / ownerPartnerCompanyId を送っても届かない（strip）', () => {
    const parsed = createEngineerBodySchema.parse({
      displayName: 'a',
      careers: [{ ...row, source: 'EXTRACTED', skillSheetExtractionId: 'x', ownerPartnerCompanyId: 'y' }],
    });
    expect(Object.keys(parsed.careers[0] ?? {}).sort()).toEqual(
      ['description', 'periodFrom', 'periodTo', 'role', 'technologies'].sort(),
    );
  });

  it('🔴 PATCH: 未指定は「変更しない」、[] は「全行削除」（両者を区別する）', () => {
    expect(updateEngineerBodySchema.parse({}).careers).toBeUndefined();
    expect(updateEngineerBodySchema.parse({ careers: [] }).careers).toEqual([]);
  });
});


describe('人材の稼働率', () => {
  it('0〜100の整数と検索区分を受け付ける', () => {
    expect(createEngineerBodySchema.parse({ displayName: 'a', utilizationRate: 0 }).utilizationRate).toBe(0);
    expect(createEngineerBodySchema.safeParse({ displayName: 'a', utilizationRate: 101 }).success).toBe(false);
    expect(createEngineerBodySchema.safeParse({ displayName: 'a', utilizationRate: 0.5 }).success).toBe(false);
    expect(engineerListQuerySchema.parse({ utilizationBand: 'UNDER_HALF' }).utilizationBand).toBe('UNDER_HALF');
    expect(engineerListQuerySchema.safeParse({ utilizationBand: 'UNKNOWN' }).success).toBe(false);
  });
});

describe('engineerSkillYearsFilter（スキルごとの経験年数。2026-12-02）', () => {
  const SKILL = '01930000-0000-7000-8000-0000000000a1';
  it('単数・配列のどちらも受け、`<UUID>:<年数>`（小数 1 桁まで）を通す', () => {
    expect(engineerSkillYearsFilter.parse(`${SKILL}:3`)).toEqual([`${SKILL}:3`]);
    expect(engineerSkillYearsFilter.parse([`${SKILL}:2.5`])).toEqual([`${SKILL}:2.5`]);
    expect(engineerSkillYearsFilter.parse(undefined)).toBeUndefined();
  });

  it.each(['Java:3', `${SKILL}:100`, `${SKILL}:2.25`, `${SKILL}:-1`, ':3', `${SKILL}:`])('%s を拒む', (value) => {
    expect(engineerSkillYearsFilter.safeParse([value]).success).toBe(false);
  });

  it('21 件以上は拒む', () => {
    expect(engineerSkillYearsFilter.safeParse(Array.from({ length: 21 }, () => `${SKILL}:1`)).success).toBe(false);
  });
});

describe('経験年数は 1 年単位（端数は切り捨て。2026-12-02）', () => {
  it('スキルの経験年数を切り捨てて受け取る', () => {
    expect(engineerSkillInputSchema.parse({ skillId: '01930000-0000-7000-8000-0000000000a1', yearsOfExperience: 2.9, level: null }).yearsOfExperience).toBe(2);
    expect(engineerSkillInputSchema.parse({ skillId: '01930000-0000-7000-8000-0000000000a1', yearsOfExperience: 0.5, level: null }).yearsOfExperience).toBe(0);
  });
});

// ✅ 2026-12-02: 経歴サマリの AI 下書きの操作（本文を受け取らない）。
describe('careerSummaryDraftBodySchema', async () => {
  const { careerSummaryDraftBodySchema } = await import('./schemas');
  it('採用・破棄は生成日時が必須、再作成は生成日時を受け取らない。本文や未定義の項目は拒否する', () => {
    expect(careerSummaryDraftBodySchema.safeParse({ operation: 'ADOPT', generatedAt: '2026-12-02T01:00:00.000Z' }).success).toBe(true);
    expect(careerSummaryDraftBodySchema.safeParse({ operation: 'DISCARD' }).success).toBe(false);
    expect(careerSummaryDraftBodySchema.safeParse({ operation: 'REQUEST' }).success).toBe(true);
    expect(careerSummaryDraftBodySchema.safeParse({ operation: 'REQUEST', generatedAt: '2026-12-02T01:00:00.000Z' }).success).toBe(false);
    expect(careerSummaryDraftBodySchema.safeParse({ operation: 'ADOPT', generatedAt: '2026-12-02T01:00:00.000Z', careerSummary: '差し替え' }).success).toBe(false);
    expect(careerSummaryDraftBodySchema.safeParse({ operation: 'REQUEST', tenantId: 'x' }).success).toBe(false);
  });
});

describe('✅ 2026-12-03: 辞書に無いスキル（freeSkills）', () => {
  const base = { displayName: '検証 太郎' };
  it('名前と経験年数を受け取り、年数は 1 年単位に切り捨てる', () => {
    const parsed = createEngineerBodySchema.parse({ ...base, freeSkills: [{ label: ' 社内FW ', yearsOfExperience: 2.7 }] });
    expect(parsed.freeSkills).toEqual([{ label: '社内FW', yearsOfExperience: 2 }]);
  });
  it('同じ名前（全角半角・大文字小文字の違いだけ）を 2 度持たない', () => {
    expect(createEngineerBodySchema.safeParse({ ...base, freeSkills: [{ label: 'ＡＢＣ', yearsOfExperience: 1 }, { label: 'abc', yearsOfExperience: 2 }] }).success).toBe(false);
  });
  it('51 件以上は拒む', () => {
    const many = Array.from({ length: 51 }, (_, i) => ({ label: `skill-${String(i)}`, yearsOfExperience: 1 }));
    expect(createEngineerBodySchema.safeParse({ ...base, freeSkills: many }).success).toBe(false);
  });
});

describe('✅ 2026-12-04 本人希望単価・所属・所属企業名・商流の境界', () => {
  it('値の範囲（単価は 0 以上の整数 / 商流は 1〜5 / 所属は OWN・BP）', () => {
    expect(updateEngineerBodySchema.parse({ desiredUnitPrice: 700_000, affiliationKind: 'BP', affiliationLabel: '  サンプル株式会社 ', commercialTier: 5 })).toEqual({
      desiredUnitPrice: 700_000,
      affiliationKind: 'BP',
      affiliationLabel: 'サンプル株式会社',
      commercialTier: 5,
    });
    expect(updateEngineerBodySchema.safeParse({ desiredUnitPrice: -1 }).success).toBe(false);
    expect(updateEngineerBodySchema.safeParse({ desiredUnitPrice: 1.5 }).success).toBe(false);
    expect(updateEngineerBodySchema.safeParse({ commercialTier: 0 }).success).toBe(false);
    expect(updateEngineerBodySchema.safeParse({ commercialTier: 6 }).success).toBe(false);
    expect(updateEngineerBodySchema.safeParse({ affiliationKind: 'PARTNER' }).success).toBe(false);
    expect(createEngineerBodySchema.safeParse({ displayName: 'a', affiliationLabel: 'あ'.repeat(101) }).success).toBe(false);
  });
  it('登録時は未指定なら送らない扱い（既定値を入れない。保存値はサービスが決める）', () => {
    const parsed = createEngineerBodySchema.parse({ displayName: 'a' });
    expect(parsed.desiredUnitPrice).toBeUndefined();
    expect(parsed.affiliationKind).toBeUndefined();
  });
});
