// `S-005` 自社人材管理の右に常設する「人材サマリ」（案件一覧の「案件サマリ」と同じ組み方）。
//
// 🔴 **一覧の取得で得た値だけを描く。** 開くたびにエンジニア詳細を読まない ——
//    詳細の閲覧は監査対象（`BR-27` / `CLAUDE.md` §3.5）であり、ここで読むと一覧を開く・
//    行を眺めるだけで `engineer.view` の監査ログが積み上がる（`HANDOFF.md` §3.3 の
//    Drawer の教訓と同じ）。詳細は下端の「詳細を開く」で `S-006` へ行き、記録はそちらが書く。
// 🔴 **ホストの自社人材管理だけで使う**（取引先の人材一覧には置かない。`page.tsx` が決める）。
// 🔴 **コピー用のタブを置かない** —— 人材情報を外部へ貼る経路は提案（`ReviewGate`）だけである
//    （`CLAUDE.md` §3.3）。案件サマリとの違いはこの 1 点で、意図したものである。
import Link from 'next/link';
import { t } from '@ses/i18n';
import { Card, SECONDARY_BUTTON_LINK_CLASSES, StatusBadge, cn } from '@ses/ui';
import type { EngineerListRowView } from '../../../lib/engineers/list-rows';
import {
  SUMMARY_PANEL_KV_KEY_CLASSES,
  SUMMARY_PANEL_KV_ROW_CLASSES,
  SUMMARY_PANEL_KV_VALUE_CLASSES,
} from '../_shared/summary-panel-classes';

type EngineerSummaryField = {
  readonly key: 'ownership' | 'skills' | 'unitPrice' | 'availableFrom' | 'location' | 'updatedOn';
  readonly label: string;
  readonly value: string;
};

/** 主要スキル（一覧と同じ上位件数）+ 残りの件数。0 件は `—`。 */
function skillsValue(row: EngineerListRowView): string {
  if (row.skills.length === 0) return t('engineers.detail.valueNone');
  const rest = row.skillCount - row.skills.length;
  const names = row.skills.join('、');
  return rest > 0 ? `${names} ${t('engineers.list.panel.moreSkills').replace('{count}', String(rest))}` : names;
}

/** 🔴 ラベルは一覧の列見出しと同じ語（同じ値に 2 つの名前を作らない）。 */
export function engineerSummaryFields(row: EngineerListRowView): readonly EngineerSummaryField[] {
  return [
    { key: 'ownership', label: t('engineers.list.column.ownership'), value: row.ownership },
    { key: 'skills', label: t('engineers.list.column.skills'), value: skillsValue(row) },
    { key: 'unitPrice', label: t('engineers.list.column.unitPrice'), value: row.unitPrice },
    { key: 'availableFrom', label: t('engineers.list.column.availableFrom'), value: row.availableFrom },
    { key: 'location', label: t('engineers.list.column.location'), value: row.location },
    { key: 'updatedOn', label: t('engineers.list.column.updatedOn'), value: row.updatedOn },
  ];
}

export function EngineerSummaryPanel({ row }: { readonly row: EngineerListRowView | null }) {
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
      <dl className="m-0 flex min-h-0 flex-1 flex-col overflow-y-auto px-4" data-testid="engineer-list-panel-basic">
        {engineerSummaryFields(row).map((field) => (
          <div key={field.key} className={SUMMARY_PANEL_KV_ROW_CLASSES}>
            <dt className={SUMMARY_PANEL_KV_KEY_CLASSES}>{field.label}</dt>
            <dd className={SUMMARY_PANEL_KV_VALUE_CLASSES} data-testid={`engineer-list-panel-field-${field.key}`}>
              {field.value}
            </dd>
          </div>
        ))}
      </dl>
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
