// 一覧の右に常設するサマリパネル（案件サマリ / 人材サマリ）の Key-Value 行の見え方。
// 🔴 2 つのパネルで同じ見え方にするための 1 定義（画面ごとに組み直さない）。
import { PANEL_KEY_WIDTH_CLASS, PANEL_KV_ROW_HEIGHT_CLASS, cn } from '@ses/ui';

/** Key-Value の 1 行。🔴 キーの列は固定幅（値の左端が縦に通る）。 */
export const SUMMARY_PANEL_KV_ROW_CLASSES = cn(
  'flex shrink-0 items-start gap-2 border-t border-border-row py-1.5',
  PANEL_KV_ROW_HEIGHT_CLASS,
);
export const SUMMARY_PANEL_KV_KEY_CLASSES = cn('shrink-0 text-cell text-fg-muted', PANEL_KEY_WIDTH_CLASS);
export const SUMMARY_PANEL_KV_VALUE_CLASSES =
  'm-0 min-w-0 flex-1 whitespace-pre-wrap wrap-anywhere text-body text-fg';
