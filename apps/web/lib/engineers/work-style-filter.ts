// apps/web/lib/engineers/work-style-filter.ts
// ✅ 2026-12-02（宮田の指示）: 自社人材管理（`S-005`）の検索パネルの「勤務形態」。
//   選択肢は 常駐可 / 週1〜4回以上出社可能 / フルリモート。
//   🔴 「週N回以上出社可能」は **常駐可の人と、週N回以上出社できる人を全部**出す
//      （「常駐＞週○回＞フルリモート」の順。述語は `@ses/db` の `engineerOfficeDaysCondition`）。
//   🔴 常駐可・フルリモートはその勤務形態の人だけ（従来の `remote` と同じ等値）。
//   ⚠️ `?remote=` は取引先の人材一覧と候補一覧（`S-016`）が使うので残す。
import { t } from '@ses/i18n';
import type { RemoteMode } from '@ses/db';

export const ENGINEER_WORK_STYLE_FILTERS = [
  'ONSITE_ONLY',
  'OFFICE_1',
  'OFFICE_2',
  'OFFICE_3',
  'OFFICE_4',
  'FULL_REMOTE',
] as const;
export type EngineerWorkStyleFilter = (typeof ENGINEER_WORK_STYLE_FILTERS)[number];

/** URL の値 → 検索条件（`@ses/db` の `EngineerSearchCriteria` の一部）。 */
export function engineerWorkStyleCriteria(
  value: EngineerWorkStyleFilter | undefined,
): { readonly workStyleRemote?: RemoteMode; readonly officeDaysMin?: number } {
  if (value === undefined) return {};
  // 🔴 `remote` には写さない（`?remote=` が同時にあっても上書きせず AND で効かせる。コードレビューの指摘）。
  if (value === 'ONSITE_ONLY' || value === 'FULL_REMOTE') return { workStyleRemote: value };
  return { officeDaysMin: Number(value.slice('OFFICE_'.length)) };
}

/** 選択肢の語（チップと保存した条件の表示も同じ語を使う）。 */
export function engineerWorkStyleFilterLabel(value: EngineerWorkStyleFilter): string {
  if (value === 'ONSITE_ONLY') return t('engineers.workStyle.ONSITE_ONLY');
  if (value === 'FULL_REMOTE') return t('engineers.workStyle.FULL_REMOTE');
  return t('engineers.searchPanel.officeDaysMin').replace('{days}', value.slice('OFFICE_'.length));
}
