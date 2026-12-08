// apps/web/app/(main)/engineers/[id]/section-card.tsx
// `S-006` のカードの器（見出し + 右上の操作 + 本文）。サーバの `page.tsx` と、編集するカード（クライアント）の
// 両方が使うので `'use client'` を付けない（状態を持たない）。
// ✅ 2026-12-04（改訂 51）: 編集中は面を淡いブルーにする（`S-012` のセクション単位編集と同じ見え方）。
import type { ReactNode } from 'react';
import { Card, cn } from '@ses/ui';

export function SectionCard({
  title,
  note,
  action,
  section,
  editing = false,
  flush = false,
  className,
  bodyClassName,
  lead,
  children,
}: {
  readonly title: string;
  readonly note?: string;
  readonly action?: ReactNode;
  /** `engineer-detail-${section}`（`id` と `data-testid`）。 */
  readonly section: string;
  /** 編集中（面の色と `data-editing`）。 */
  readonly editing?: boolean;
  /** 本文の余白を中身に任せる（コピペ用サマリの面は自分で余白を持つ）。 */
  readonly flush?: boolean;
  readonly className?: string;
  readonly bodyClassName?: string;
  /**
   * ✅ 2026-12-04（改訂 52。宮田の指示「右のスキルシートの高さを基本情報と合わせて」）: タブの先頭のカード。
   * 右カラムの上端をこのカードに揃える（`match` は高さも揃える = 基本情報）。`column-sync.tsx` が読む。
   */
  readonly lead?: 'match' | 'offset';
  readonly children: ReactNode;
}) {
  return (
    <Card
      id={`engineer-detail-${section}`}
      className={cn(editing && 'bg-brand-bg', className)}
      data-testid={`engineer-detail-${section}`}
      data-editing={editing ? 'true' : 'false'}
      data-detail-lead={lead}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className="m-0 text-lg font-semibold text-fg">
          {title}
          {note === undefined ? null : <span className="ml-1 text-xs font-normal text-fg-muted">{note}</span>}
        </h2>
        {action ?? null}
      </div>
      {flush ? children : <div className={cn('px-4 py-4', bodyClassName)}>{children}</div>}
    </Card>
  );
}
