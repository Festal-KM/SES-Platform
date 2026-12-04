'use client';
// apps/web/app/(main)/engineers/[id]/column-sync.tsx
// ✅ 2026-12-04（docs/04 §S-006 改訂 52。宮田の指示「右側のスキルシートセクションの高さを基本情報セクションと合わせて」）:
//    2 カラム（`lg` 以上）のとき、右カラムの上端をタブの先頭のカードの上端に揃え（タブの帯の分だけ下げる）、
//    先頭のカードが基本情報（`data-detail-lead="match"`）なら**スキルシートの高さを基本情報の高さに合わせる**。
//
// 🔴 2 つのカラムは別の流れ（左はタブの中身）なので CSS の行では揃えられない。寸法を読み、外枠に CSS 変数
//    （`--detail-right-offset` / `--detail-sheet-height`）を置くだけにする（`chat-viewport-height.tsx` と同じ作法）。
//    1 カラム（`lg` 未満）では変数を外す（縦に積むだけ）。
// 🔴 高さが合わないとき（スキルシートの中身が多い）は、スキルシートの版の一覧がカードの中でスクロールする。
import { useLayoutEffect } from 'react';

const TWO_COLUMN_QUERY = '(min-width: 64rem)'; // Tailwind の `lg`（既定のブレークポイント。独自定義しない）

export function EngineerDetailColumnSync() {
  useLayoutEffect(() => {
    const grid = document.querySelector<HTMLElement>('[data-detail-grid]');
    if (grid === null) return;
    const media = window.matchMedia(TWO_COLUMN_QUERY);

    const update = (): void => {
      const lead = [...grid.querySelectorAll<HTMLElement>('[data-detail-lead]')].find((element) => element.offsetParent !== null);
      if (!media.matches || lead === undefined) {
        grid.style.removeProperty('--detail-right-offset');
        grid.style.removeProperty('--detail-sheet-height');
        return;
      }
      const leadBox = lead.getBoundingClientRect();
      grid.style.setProperty('--detail-right-offset', `${String(Math.max(0, leadBox.top - grid.getBoundingClientRect().top))}px`);
      if (lead.dataset.detailLead === 'match') grid.style.setProperty('--detail-sheet-height', `${String(leadBox.height)}px`);
      else grid.style.removeProperty('--detail-sheet-height');
    };

    const observer = new ResizeObserver(update);
    observer.observe(grid);
    for (const element of grid.querySelectorAll('[data-detail-lead]')) observer.observe(element);
    // タブの切替（表示される先頭のカードが変わる）も拾う。
    const mutations = new MutationObserver(() => {
      for (const element of grid.querySelectorAll('[data-detail-lead]')) observer.observe(element);
      update();
    });
    mutations.observe(grid, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'data-state'] });
    media.addEventListener('change', update);
    update();
    return () => {
      observer.disconnect();
      mutations.disconnect();
      media.removeEventListener('change', update);
      grid.style.removeProperty('--detail-right-offset');
      grid.style.removeProperty('--detail-sheet-height');
    };
  }, []);
  return null;
}
