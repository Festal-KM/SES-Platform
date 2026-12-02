// apps/web/app/(main)/engineers/engineer-summary-panel.render.test.tsx
// 自社人材管理の右に常設する「人材サマリ」（案件サマリと同じ組み方）。
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { t } from '@ses/i18n';
import type { EngineerListRowView } from '../../../lib/engineers/list-rows';
import { EngineerSummaryPanel, engineerSummaryFields } from './engineer-summary-panel';

const ENGINEER_A = '01930000-0000-7000-8000-0000000000e1';

function row(overrides: Partial<EngineerListRowView> = {}): EngineerListRowView {
  return {
    id: ENGINEER_A,
    displayName: '架空 太郎',
    ownership: '自社',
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
    ...overrides,
  };
}

function render(
  value: EngineerListRowView | null,
  tab?: 'BASIC' | 'COPY',
  tabHrefOf?: (tab: 'BASIC' | 'COPY') => string,
): string {
  return renderToStaticMarkup(createElement(EngineerSummaryPanel, { row: value, tab, tabHrefOf }));
}

const tabHref = (tab: 'BASIC' | 'COPY') => `/engineers?selected=${ENGINEER_A}&panelTab=${tab}`;

describe('人材サマリ（自社人材管理の右パネル）', () => {
  it('氏名・稼働状況・一覧と同じ語のラベルで項目を出し、詳細への導線を 1 つ置く', () => {
    const html = render(row());
    expect(html).toContain('data-testid="engineer-list-panel"');
    expect(html).toContain(`data-engineer-id="${ENGINEER_A}"`);
    expect(html).toContain('data-testid="engineer-list-panel-name">架空 太郎</h2>');
    expect(html).toContain('待機中');
    for (const key of ['ownership', 'skills', 'unitPrice', 'availableFrom', 'residence', 'workStyle', 'updatedOn']) {
      expect(html).toContain(`data-testid="engineer-list-panel-field-${key}"`);
    }
    expect(html).toContain(t('engineers.list.column.unitPrice'));
    expect(html).toContain('600,000〜750,000 円');
    const open = /<a ([^>]*)>([^<]*)<\/a>/.exec(html);
    expect(open?.[1]).toContain(`href="/engineers/${ENGINEER_A}"`);
    expect(open?.[1]).toContain('data-testid="engineer-list-panel-open"');
    expect(open?.[2]).toBe(t('engineers.list.panel.detail'));
    // 🔴 `h1` は帯が持つ（1 画面 1 つ）。
    expect(html).not.toContain('<h1');
    // タブの URL を渡さないときはタブを描かない（基本情報だけ）。
    expect(html).not.toContain('engineer-list-panel-tabs');
  });

  it('主要スキルは一覧と同じ上位件数を出し、残りを件数で添える', () => {
    const skills = engineerSummaryFields(row()).find((field) => field.key === 'skills');
    expect(skills?.value).toBe(`Java、AWS、React ${t('engineers.list.panel.moreSkills').replace('{count}', '2')}`);
    const exact = engineerSummaryFields(row({ skillCount: 3 })).find((field) => field.key === 'skills');
    expect(exact?.value).toBe('Java、AWS、React');
    const none = engineerSummaryFields(row({ skills: [], skillCount: 0 })).find((field) => field.key === 'skills');
    expect(none?.value).toBe(t('engineers.detail.valueNone'));
  });

  it('行が 1 件も無いときは空の案内だけを出す（詳細への導線を描かない）', () => {
    const html = render(null);
    expect(html).toContain('data-testid="engineer-list-panel-empty"');
    expect(html).toContain(t('engineers.list.panel.empty'));
    expect(html).not.toContain('engineer-list-panel-open');
  });

  it('「基本情報」「コピペ用サマリ」のタブをリンクで出し、開いているタブに aria-current を付ける', () => {
    const html = render(row(), 'BASIC', tabHref);
    expect(html).toContain('data-testid="engineer-list-panel-tabs"');
    const basic = /<a ([^>]*)>([^<]*)<\/a>/.exec(html.slice(html.indexOf('engineer-list-panel-tabs')));
    expect(basic?.[1]).toContain('aria-current="page"');
    expect(basic?.[2]).toBe(t('engineers.list.panel.tab.basic'));
    expect(html).toContain('data-testid="engineer-list-panel-tab-copy"');
    expect(html).toContain(t('engineers.list.panel.tab.copy'));
    expect(html).toContain('data-testid="engineer-list-panel-basic"');
    expect(html).not.toContain('engineer-list-panel-copy-text');
  });

  it('コピペ用サマリのタブでは、氏名・所属を含まない貼り付け用の本文を出す', () => {
    const html = render(row(), 'COPY', tabHref);
    expect(html).toContain('data-testid="engineer-list-panel-copy-text"');
    expect(html).toContain('data-testid="engineer-list-panel-copy-button"');
    expect(html).not.toContain('data-testid="engineer-list-panel-basic"');
    const text = /data-testid="engineer-list-panel-copy-text"[^>]*>([^<]*)</.exec(html)?.[1] ?? '';
    expect(text).toContain('600,000〜750,000 円');
    expect(text).not.toContain('架空 太郎');
    // 見出し（どの人材か）はタブより上に残る。
    expect(html).toContain('data-testid="engineer-list-panel-name">架空 太郎</h2>');
  });
});
