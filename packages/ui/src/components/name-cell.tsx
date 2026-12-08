// packages/ui/src/components/name-cell.tsx
// 一覧テーブルの名称セル（企業名・案件名・エンジニア名）。T-11-12。
// docs/04 §10.3「長い名称」の共通規約（改訂 12 / §11-14 / `U-16`）を 1 か所で実装する:
//
//   | ブレークポイント | 描き方 | 理由 |
//   |---|---|---|
//   | `lg` 以上 | 1 行で切り詰め（`truncate`）+ `title` 属性で全文 + 🔴 同じ行に全文へ到達する導線（`href`） | 1 万件を縦に走査する場では行の高さが揃うことが比較の前提（§11-12） |
//   | `lg` 未満 | 折り返し（`whitespace-normal`） | 触端末では hover が無くツールチップを開けない。切り詰めると名称の末尾が読めず `CLAUDE.md` §13.3 に反する |
//
// 🔴 **導線（`href`）が無い名称は、どのブレークポイントでも切り詰めない。** 規約の `lg` 以上の形は
//    「切り詰め + 全文への導線」の**組**であり、導線を欠いたまま切り詰めると「隠していないが読めない」に
//    なる（§11-14）。詳細画面を持たない表（`S-011` の公開先テーブル）はこの枝で描く。
// 🔴 **名称列の下限幅 10rem（`min-w-40`）はどのブレークポイントでも維持する**（`1a1e7f8`。`T-08-11` の
//    折り返し検出器が CI で捕捉した「名称列だけが 62px に潰れる」の再発防止）。
// 🔴 **`lg` 以上の上限幅（`max-w-64`）は切り詰めを成立させるためにある。** `table-layout: auto` の表では、
//    `white-space: nowrap` の内容がそのまま列の最小幅になり、上限が無いと列が名称の全長まで伸びて
//    切り詰めが起きない（表が器の中で横にスクロールするだけになる）。`table-layout: fixed` の表
//    （`S-016`）では列幅は `<th>` の指定で決まり、この上限は効かない（害も無い）。
// 🔴 **切り詰めは `<td>` の内側の `<span>` に掛ける**（`<a>` 自身に掛けない）。`T-08-11` の検出器は `<a>` の
//    `scrollWidth > clientWidth` を `clipped-x`（読めない・押せない）とみなす。切り詰めるのは**列**であって
//    リンクではないので、器の側で溢れを閉じ込める。`<a>` はインラインのまま全文を持ち、`title` と導線で
//    全文へ到達できる（判定は緩めていない。`tests/e2e/support/assertions.ts`）。
// 🔴 **文言を持たない**（名称・導線の部品は呼び出し側が渡す）。**`next/link` に依存しない** —— Next.js の
//    画面は `linkComponent={Link}` で `next/link` を渡す（既定は素の `<a>`）。
// 🔴 **導線が無い名称に行内の操作を載せる場合（`S-015` のプレビュー選択ボタン。T-12-17 ④）は `nameComponent`
//    で渡す。** `href={null}` の枝でだけ使われ、**切り詰めの規約は変わらない**（導線が無い = どのブレークポイント
//    でも切り詰めない）。ボタンは全文へ「到達する」導線ではなく行内の操作なので、`href` の枝（切り詰め + 導線の
//    組）に寄せてはならない（§11-14）。
// 🔴 `'use client'` を付けない（状態もイベントハンドラも持たない。`../index.ts` 規約 4）。
//
// 🔴 T-22-01（デザイントークン）: 実色（`text-slate-900`）を semantic トークン（`text-fg`。同値）に
//    置き換え、**導線（`<a>`）と行内操作（`nameComponent`）に共通のフォーカスリングを付けた**
//    （`docs/04` §7.10「全プリミティブで同一」）。一覧を Tab で走るとき、名称セルだけリングの形が
//    違うと現在位置が読めない。⚠️ **リングの語は literal で書く**（`FOCUS_RING_CLASSES` を
//    import して結合しても同じ結果になるが、ここは**クラス定数として外へ export している**ため、
//    定数の値が実行時の結合に依存しない形を保つ。語の意味は `../lib/state-classes.ts` が一次資料）。
import type { ComponentType, ReactNode } from 'react';
import { cn } from '../lib/cn.js';
import { TableCell, type TableCellProps } from './table.js';

/** 名称列の下限幅（10rem。`1a1e7f8`）。どのブレークポイントでも維持する。 */
export const NAME_CELL_MIN_WIDTH_CLASS = 'min-w-40';
/** `lg` 以上の上限幅（切り詰めを成立させる。導線がある名称にだけ掛ける）。 */
export const NAME_CELL_MAX_WIDTH_CLASS = 'lg:max-w-64';
/** 導線がある名称の本文の器: `lg` 未満は折り返し（親 `<td>` の `whitespace-normal` を継承）、`lg` 以上は 1 行切り詰め。 */
export const NAME_CELL_TEXT_CLASSES = 'block lg:truncate';
/** 導線が無い名称の本文の器: どのブレークポイントでも折り返す。 */
export const NAME_CELL_TEXT_WRAP_CLASSES = 'block';
/**
 * 導線（詳細画面へのリンク）の見た目。既存の一覧（`S-005` / `S-010`）と同じ語。
 * 🔴 T-22-01: 実色（`text-slate-900`）を `docs/04` §7.9 の `--color-fg`（**同値**）に置き換えた。
 *    **文字サイズを持たない**（セルの `--text-cell` を継ぐ。名称だけ大きくしない）。
 */
export const NAME_CELL_LINK_CLASSES = 'font-medium text-fg underline outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2';

/**
 * ✅✅ **行全体を当たり判定にするリンク**（2026-10-16。人間の明示指示「列をクリックしたら
 * 右側エリアに表示されるようにする。案件タイトルもリンクにしない」）。
 *
 * 🔴 **`<tr>` にリンクは張れない**ので、名称セルの中の `<a>` を**疑似要素で行いっぱいに
 *    広げる**（`::after` を `position:absolute; inset:0`。親の `<tr>` が `relative`）。
 *    行あたり `<a>` は **1 つ**であり、全セルを `<a>` で包む案（8 列 × 50 行 = 400 個）とは違う。
 * 🔴 **クライアント JS を使わない。** この表はサーバで描く（`DataTable` 冒頭の受け入れ基準 3）。
 * 🔴 **キーボードで到達できる** —— 実体は `<a>` であり、Tab で止まり Enter で開く。
 *    読み上げは名称を読む（`<a>` の中身が名称だから）。
 * 🔴 **下線を引かない。** これは「詳細画面へのリンク」ではなく**行を開く操作**であり、
 *    人間の指示は「案件タイトルもリンクにしない」である。見た目は素の文字のままにする。
 * ⚠️ **行の中に他の操作を置かない。** 置くとこの `::after` が上に乗って押せなくなる
 *    （置きたくなったら、その操作に `relative z-10` を与えること）。
 */
export const NAME_CELL_ROW_LINK_CLASSES =
  'font-medium text-fg outline-none after:absolute after:inset-0 after:content-[""] focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2';

/** 導線の部品が受け取る props（`next/link` の `Link` がそのまま満たす）。 */
export type NameCellLinkProps = {
  readonly href: string;
  readonly className: string;
  readonly children: ReactNode;
  readonly 'data-testid'?: string;
};

/** 導線が無い名称に載せる行内操作の部品が受け取る props（`href={null}` の枝でだけ使われる）。 */
export type NameCellNameProps = {
  readonly className: string;
  readonly children: ReactNode;
  readonly 'data-testid'?: string;
};

/** 行内操作（`nameComponent`）の見た目。折り返す名称の器なので `inline`（`inline-block` だと語の途中で折り返せない）。 */
export const NAME_CELL_ACTION_CLASSES = 'text-left font-medium text-fg underline outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2';

function DefaultLink({ href, className, children, ...rest }: NameCellLinkProps) {
  return (
    <a href={href} className={className} {...rest}>
      {children}
    </a>
  );
}

export type NameCellProps = Omit<TableCellProps, 'whitespace' | 'children' | 'title'> & {
  /** 名称の全文。本文と `title`（ツールチップ）の両方に使う。 */
  readonly name: string;
  /**
   * 全文へ到達する導線（詳細画面の URL）。🔴 `null` ならリンクを描かず、どのブレークポイントでも切り詰めない
   * （ファイル冒頭）。
   */
  readonly href: string | null;
  /** 導線を描く部品。既定は素の `<a>`。Next.js の画面は `next/link` の `Link` を渡す。 */
  readonly linkComponent?: ComponentType<NameCellLinkProps>;
  /**
   * 導線が無い名称に載せる行内操作の部品（`S-015` のプレビュー選択ボタン）。🔴 `href` が `null` のときだけ描かれ、
   * `href` があるときは無視される（導線と行内操作を同じ名称に重ねない）。
   */
  readonly nameComponent?: ComponentType<NameCellNameProps>;
  /** 導線（`<a>`）または行内操作（`nameComponent`）に付ける `data-testid`。セル自身の testid は `data-testid` で渡す。 */
  readonly linkTestId?: string;
  /**
   * ✅ **2026-10-16: 行全体を当たり判定にする**（`NAME_CELL_ROW_LINK_CLASSES` の 🔴）。
   * 🔴 **切り詰めない** —— 行を開くのが目的であり、名称は折り返して全文が読める形にする。
   */
  readonly stretch?: true;
  /**
   * ✅ **2026-10-15: 名称の前に置く小さな印**（人間が提示した案件一覧の画像: 状態の色の点）。
   *
   * 🔴 **語を持たせない。** ここに入るのは `StatusDot` のような**同じ行の語の補助**であり、
   *    ここにしか無い情報を置くと、切り詰めた名称の前に読めない記号が増えるだけになる。
   * 🔴 **折り返しの外に置く**（名称の `span` の外）—— 中に入れると 2 行目の行頭に点が回り込む。
   */
  readonly leading?: ReactNode;
  /** 名称の隣に置くセル内操作。リンクの外に描く。 */
  readonly trailing?: ReactNode;
};

export function NameCell({
  name,
  href,
  stretch,
  linkComponent: LinkComponent = DefaultLink,
  nameComponent: NameComponent,
  linkTestId,
  leading,
  trailing,
  className,
  ...props
}: NameCellProps) {
  const content = (
    <span
      className={href === null || stretch === true ? NAME_CELL_TEXT_WRAP_CLASSES : NAME_CELL_TEXT_CLASSES}
      title={name}
    >
      {/* 🔴 **印は名称の器の「中」に置く。** 器は `block`（`lg:truncate` のため）なので、
          外に素の兄弟として置くと**行が分かれて行高が 2 倍になる**（2026-10-15 の実測:
          47 → 70px）。中に置けば同じ行に流れ、切り詰めも効いたままである。
          🔴 **リンク（`<a>`）の中には入れない** —— 印は名称の一部ではない。 */}
      {leading === undefined ? null : (
        <span className="mr-2 inline-block align-middle">{leading}</span>
      )}
      {href === null ? (
        NameComponent === undefined ? (
          name
        ) : (
          <NameComponent className={NAME_CELL_ACTION_CLASSES} data-testid={linkTestId}>
            {name}
          </NameComponent>
        )
      ) : (
        <LinkComponent
          href={href}
          className={stretch === true ? NAME_CELL_ROW_LINK_CLASSES : NAME_CELL_LINK_CLASSES}
          data-testid={linkTestId}
        >
          {name}
        </LinkComponent>
      )}
    </span>
  );

  return (
    <TableCell
      whitespace="normal"
      className={cn(
        NAME_CELL_MIN_WIDTH_CLASS,
        // 🔴 行いっぱいのリンクのときは切り詰めない（上の 🔴）。
        href === null || stretch === true ? null : NAME_CELL_MAX_WIDTH_CLASS,
        className,
      )}
      {...props}
    >
      {trailing === undefined ? content : (
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="min-w-0">{content}</div>
          {trailing}
        </div>
      )}
    </TableCell>
  );
}
