'use client';
// apps/web/app/_components/expandable-text.tsx
// ✅ 2026-12-04（宮田の指示「人材詳細ページの UI 改善」§6-2）: 長い自由記述を既定で数行に畳み、「もっと見る」で全文を開く。
//    人材詳細（`S-006`）の経歴サマリ・メモで使う。**他の詳細画面の長文でも使えるよう `_components` に置いた**
//    （`multi-select.tsx` と同じ置き場。`packages/ui` の `'use client'` は overlay 部品に限られているため）。
//
// 🔴 文字列だけを受け取る（`children` を持たない）。改行は保つ。文言は呼び出し側が `packages/i18n` から渡す。
// 🔴 短い文は畳まない（押しても何も増えない導線を置かない）。全文は常に DOM に在る（畳むのは見た目だけ）。
// 🔴 `data-testid` は呼び出し側が文字列リテラルで渡し、ここでは素通しする（凍結の検査が呼び出し側で値を読む）。
import { useState } from 'react';
import { CARD_ACTION_LINK_CLASSES, cn } from '@ses/ui';

/** これを超える文字数、または `collapsedLines` を超える行数なら畳む。 */
const EXPANDABLE_TEXT_THRESHOLD = 160;

const CLAMP_CLASSES: Readonly<Record<3 | 4 | 6, string>> = {
  3: 'line-clamp-3',
  4: 'line-clamp-4',
  6: 'line-clamp-6',
};

export function ExpandableText({
  text,
  moreLabel,
  lessLabel,
  collapsedLines = 4,
  className,
  ...passThrough
}: {
  readonly text: string;
  readonly moreLabel: string;
  readonly lessLabel: string;
  /** 畳んだときの行数。既定 4。 */
  readonly collapsedLines?: 3 | 4 | 6;
  readonly className?: string;
  readonly 'data-testid'?: string;
}) {
  const [open, setOpen] = useState(false);
  const long = text.length > EXPANDABLE_TEXT_THRESHOLD || text.split('\n').length > collapsedLines;
  return (
    <div className={className} {...passThrough}>
      <p className={cn('m-0 whitespace-pre-wrap break-words text-body leading-relaxed text-fg', long && !open && CLAMP_CLASSES[collapsedLines])}>
        {text}
      </p>
      {long ? (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cn('mt-1', CARD_ACTION_LINK_CLASSES)}>
          {open ? lessLabel : moreLabel}
        </button>
      ) : null}
    </div>
  );
}
