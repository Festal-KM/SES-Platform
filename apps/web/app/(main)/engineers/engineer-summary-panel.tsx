// `S-005` 自社人材管理の右に常設する「人材サマリ」（案件一覧の「案件サマリ」と同じ組み方）。
//
// 🔴 **一覧の取得で得た値だけを描く。** 開くたびにエンジニア詳細を読まない ——
//    詳細の閲覧は監査対象（`BR-27` / `CLAUDE.md` §3.5）であり、ここで読むと一覧を開く・
//    行を眺めるだけで `engineer.view` の監査ログが積み上がる（`HANDOFF.md` §3.3 の
//    Drawer の教訓と同じ）。詳細は下端の「詳細を開く」で `S-006` へ行き、記録はそちらが書く。
// 🔴 **ホストの自社人材管理だけで使う**（取引先の人材一覧には置かない。`page.tsx` が決める）。
// ✅ 2026-12-02: 案件サマリと同じく「基本情報」「コピペ用サマリ」のタブを持つ（宮田の指示）。
//    🔴 コピペ用サマリは社外へ貼られる文面なので、氏名・連絡先・内部メモを載せない（所属は自社の雇用区分だけ。本文はサーバで組む）
//    （`lib/engineers/copy-summary.ts`。`CLAUDE.md` §3.3 の PII 層・商流層と同じ線）。
import Link from 'next/link';
import { t } from '@ses/i18n';
import { Card, NAV_TAB_CLASSES, NAV_TAB_CURRENT_CLASSES, SECONDARY_BUTTON_LINK_CLASSES, StatusBadge, cn } from '@ses/ui';
import { ENGINEER_PANEL_TABS, type EngineerListRowView, type EngineerPanelTab } from '../../../lib/engineers/list-rows';
import { CopySummaryPane } from '../_shared/copy-summary-pane';
import {
  SUMMARY_PANEL_KV_KEY_CLASSES,
  SUMMARY_PANEL_KV_ROW_CLASSES,
  SUMMARY_PANEL_KV_VALUE_CLASSES,
} from '../_shared/summary-panel-classes';

type EngineerSummaryField = {
  readonly key:
    | 'ownership'
    | 'skills'
    | 'unitPrice'
    | 'availableFrom'
    | 'residence'
    | 'workStyle'
    | 'updatedOn'
    | 'publicMemo'
    | 'internalMemo';
  readonly label: string;
  /** 配列は 1 件 1 行で出す（✅ 2026-12-02: スキル。空配列は `—`）。 */
  readonly value: string | readonly string[];
};

/**
 * ✅ 2026-12-02（宮田の指示）: 「基本情報」はこの 9 項目をこの順で出す。
 * 🔴 ラベルは一覧の列見出しと同じ語を使い、語が違う「スキル」（列は主要スキル = 上位 3 件）と
 *    「在住地」（列は在住）だけサマリ用の語を持つ。スキルは全件を経験年数つきで 1 件 1 行に出す。
 *    メモの改行は値のクラス（`whitespace-pre-wrap`）が保つ。
 */
export function engineerSummaryFields(row: EngineerListRowView): readonly EngineerSummaryField[] {
  return [
    { key: 'ownership', label: t('engineers.list.column.ownership'), value: row.ownership },
    { key: 'skills', label: t('engineers.list.panel.field.skills'), value: row.skillYears },
    { key: 'unitPrice', label: t('engineers.list.column.unitPrice'), value: row.unitPrice },
    { key: 'availableFrom', label: t('engineers.list.column.availableFrom'), value: row.availableFrom },
    { key: 'residence', label: t('engineers.list.panel.field.residence'), value: row.residence },
    { key: 'workStyle', label: t('engineers.list.column.workStyle'), value: row.workStyle },
    { key: 'updatedOn', label: t('engineers.list.column.updatedOn'), value: row.updatedOn },
    { key: 'publicMemo', label: t('engineers.publicMemo.label'), value: row.publicMemo },
    { key: 'internalMemo', label: t('engineers.internalMemo.label'), value: row.internalMemo },
  ];
}

/** タブの並び（🔴 リンク 2 本。`role="tablist"` を自作しない。案件サマリと同じ判断）。 */
const PANEL_TAB_BAR_CLASSES = 'flex shrink-0 items-stretch gap-4 border-b border-border px-4';

export function EngineerSummaryPanel({ row, tab = 'BASIC', tabHrefOf }: {
  readonly row: EngineerListRowView | null;
  /** 開いているタブ（出所は URL の `?panelTab=`。画面は状態を持たない）。 */
  readonly tab?: EngineerPanelTab;
  /** そのタブを開く URL（検索条件・ページ・開いている行を保つ）。無ければタブを描かない。 */
  readonly tabHrefOf?: (tab: EngineerPanelTab) => string;
}) {
  if (row === null) {
    return (
      <Card className="h-full" data-testid="engineer-list-panel">
        <div className="p-4">
          <p className="m-0 text-body text-fg-muted" data-testid="engineer-list-panel-empty">
            {t('engineers.list.panel.empty')}
          </p>
        </div>
      </Card>
    );
  }

  // 🔴 タブの語と面の対応はこの 1 つの配列で決まる（値集合の出所は `ENGINEER_PANEL_TABS`）。
  const tabs: readonly { readonly value: EngineerPanelTab; readonly label: string }[] = [
    { value: 'BASIC', label: t('engineers.list.panel.tab.basic') },
    { value: 'COPY', label: t('engineers.list.panel.tab.copy') },
  ];
  if (tabs.length !== ENGINEER_PANEL_TABS.length) {
    throw new Error('人材サマリのタブの語が ENGINEER_PANEL_TABS と一致しません');
  }

  return (
    <Card
      className="flex h-full min-h-0 flex-col overflow-hidden"
      data-testid="engineer-list-panel"
      data-engineer-id={row.id}
    >
      {/* 氏名 + 稼働状況。🔴 `h1` にしない（画面の `h1` は帯が持つ。1 画面 1 つ）。 */}
      <div className="flex shrink-0 flex-col gap-2 p-4">
        <h2 className="m-0 min-w-0 text-lg font-bold text-fg" data-testid="engineer-list-panel-name">
          {row.displayName}
        </h2>
        <div data-testid="engineer-list-panel-status">
          <StatusBadge entity="engineer" state={row.availabilityState} label={row.availability} />
        </div>
      </div>
      {tabHrefOf === undefined ? null : (
        <div className={PANEL_TAB_BAR_CLASSES} data-testid="engineer-list-panel-tabs">
          {tabs.map((item) => (
            <Link
              key={item.value}
              className={item.value === tab ? NAV_TAB_CURRENT_CLASSES : NAV_TAB_CLASSES}
              href={tabHrefOf(item.value)}
              aria-current={item.value === tab ? 'page' : undefined}
              data-testid={`engineer-list-panel-tab-${item.value.toLowerCase()}`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}
      {tab === 'COPY' && tabHrefOf !== undefined ? (
        <CopySummaryPane
          kind="engineer"
          text={row.copySummary}
          messages={{
            label: t('engineers.list.panel.tab.copy'),
            hint: t('engineers.list.panel.copy.hint'),
            copy: t('projects.list.panel.copy.action'),
            copied: t('projects.list.panel.copy.copied'),
            failed: t('projects.list.panel.copy.failed'),
          }}
        />
      ) : (
        <dl className="m-0 flex min-h-0 flex-1 flex-col overflow-y-auto px-4" data-testid="engineer-list-panel-basic">
          {engineerSummaryFields(row).map((field) => (
            <div key={field.key} className={SUMMARY_PANEL_KV_ROW_CLASSES}>
              <dt className={SUMMARY_PANEL_KV_KEY_CLASSES}>{field.label}</dt>
              <dd className={SUMMARY_PANEL_KV_VALUE_CLASSES} data-testid={`engineer-list-panel-field-${field.key}`}>
                {typeof field.value === 'string' ? (
                  field.value
                ) : field.value.length === 0 ? (
                  t('engineers.detail.valueNone')
                ) : (
                  <ul className="m-0 list-none p-0">
                    {field.value.map((line, index) => (
                      <li key={index}>{line}</li>
                    ))}
                  </ul>
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {/* 下端の操作は 1 つだけ（案件サマリと同じ）。🔴 secondary —— primary は帯の登録が持つ。 */}
      <div className="mt-auto flex shrink-0 flex-col gap-2 border-t border-border p-4">
        <Link
          className={cn(SECONDARY_BUTTON_LINK_CLASSES, 'w-full')}
          href={`/engineers/${row.id}`}
          data-testid="engineer-list-panel-open"
        >
          {t('engineers.list.panel.detail')}
        </Link>
      </div>
    </Card>
  );
}
