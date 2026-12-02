// apps/web/lib/engineers/copy-summary.test.ts
import { describe, expect, it } from 'vitest';
import { t } from '@ses/i18n';
import { engineerCopySummary } from './copy-summary';
import type { EngineerListRowView } from './list-rows';

function row(overrides: Partial<EngineerListRowView> = {}): EngineerListRowView {
  return {
    id: '01930000-0000-7000-8000-0000000000e1',
    displayName: '架空 太郎',
    ownership: '取引先',
    skills: ['Java', 'AWS', 'React'],
    skillCount: 5,
    unitPrice: '600,000〜750,000 円',
    availableFrom: '2026-11-01',
    location: '東京都・一部リモート可',
    residence: '東京都',
    workStyle: '週3回まで出社可能',
    availability: '待機中',
    availabilityState: 'STANDBY',
    updatedOn: '2026-09-05',
    skillYears: 'Java 5年、AWS 3年、React 1年',
    publicMemo: '長期の案件を希望',
    internalMemo: '社内メモ：面談の評価が高い',
    ...overrides,
  };
}

const open = t('projects.list.panel.copy.labelOpen');
const close = t('projects.list.panel.copy.labelClose');

describe('人材のコピペ用サマリ', () => {
  it('スキル・単価・稼働可能時期・在住・希望勤務形態をこの順で、貼り付け用の見出し付きで出す', () => {
    expect(engineerCopySummary(row())).toBe([
      `${open}${t('engineers.copy.skills')}${close}Java、AWS、React ${t('engineers.list.panel.moreSkills').replace('{count}', '2')}`,
      `${open}${t('engineers.copy.unitPrice')}${close}600,000〜750,000 円`,
      `${open}${t('engineers.copy.availableFrom')}${close}2026-11-01`,
      `${open}${t('engineers.copy.residence')}${close}東京都`,
      `${open}${t('engineers.copy.workStyle')}${close}週3回まで出社可能`,
    ].join('\n'));
  });

  it('🔴 氏名・所属区分（商流）・稼働状況・更新日を載せない', () => {
    const text = engineerCopySummary(row());
    expect(text).not.toContain('架空 太郎');
    expect(text).not.toContain('取引先');
    expect(text).not.toContain('待機中');
    expect(text).not.toContain('2026-09-05');
  });

  it('🔴 2026-12-02: 公開メモ・内部メモと経験年数つきのスキル一覧を載せない', () => {
    const text = engineerCopySummary(row());
    expect(text).not.toContain('長期の案件を希望');
    expect(text).not.toContain('社内メモ');
    expect(text).not.toContain('5年');
  });

  it('未設定（—）の項目は行ごと出さない', () => {
    const none = t('engineers.detail.valueNone');
    const text = engineerCopySummary(row({ skills: [], skillCount: 0, unitPrice: none, residence: none, workStyle: none }));
    expect(text).toBe(`${open}${t('engineers.copy.availableFrom')}${close}2026-11-01`);
  });
});
