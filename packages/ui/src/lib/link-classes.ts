// packages/ui/src/lib/link-classes.ts
// 画面内の副次的な導線（一覧へ戻る / 次のページ / 条件を外す / キャンセル）の見た目。
// SP-21 T-21-04 で `globals.css` の `.ses-secondary-link` から移した。
//
// ============================================================================
// 🔴 なぜコンポーネントではなく**クラス定数**なのか
// ============================================================================
// `.ses-secondary-link` は移行前の実測で **39 箇所 / 17 ファイル**にあり、その内訳は
// `next/link` の `<Link>` / 素の `<a>` / `<button type="button">` の 3 種類である
// （T-21-03 が「一部だけ移すと片方だけ直る状態を作る」として一括で T-21-04 に残した）。
//
//   - `<Link>` を包むコンポーネントを `packages/ui` に置くと、**UI パッケージが
//     `next/link` に依存する**（`CLAUDE.md` §2.1 の依存方向はフレームワーク依存を
//     `apps/*` 側に閉じている）。
//   - `<a>` 用と `<Link>` 用に 2 つ作れば、**「同じ見た目のローカル実装を 2 つ作らない」**
//     （SP-21 T-21-02 ①）に自分から反する。
//
// したがって**見た目だけを定数**にし、要素の選択は呼び出し側に残す。
//
// ============================================================================
// 🔴 なぜ「間隔あり」と「間隔なし」で定数を 2 つに分けるのか
// ============================================================================
// 旧 `.ses-secondary-link` は `margin-top: 1rem` を**規則の中に内包**していた。移行時に
// その `mt-4` を基底へそのまま持ち込んだところ、**横並びの操作行 11 箇所で誤って効いた**:
//
//   - `flex items-center` の行（`S-007` / `S-012` の 保存＋キャンセル、`S-013` の取り消し、
//     検索の 送信＋条件を解除）で、隣の `Button` に対してリンクの中心が **8px 下にずれる**
//   - `<nav className="mt-4 flex …">` の中では、器とリンクの両方に `mt-4` が乗って
//     **上余白が 32px に二重化**する
//
// 🔴 そして `className="mt-0"` では直せない —— `cn()` は `tailwind-merge` ではなく、
//    `.mt-0` と `.mt-4` のどちらが勝つかは**生成 CSS の順**に委ねられる（`./cn.ts` の規律 2。
//    `components/field.tsx` 冒頭の「間隔は置かれる文脈が決める。基底に入れると `cn()` では
//    打ち消せない」と同じ話である）。**打ち消せない値を基底に入れない。**
//
// | `.ses-secondary-link` の宣言 | Tailwind | 置き場所 |
// |---|---|---|
// | `display: inline-block` | `inline-block` | 両方の定数（見た目そのもの） |
// | `font-size: 0.875rem` | `text-body`（14px。**実寸は同じ**） | 同上。T-22-01 で §7.9 の 6 トークン（役割名）で参照する形にした |
// | `color: var(--ses-muted)`（`#6b7280`） | `text-fg-muted`（`slate-500` = `#64748b`） | 同上。`--ses-muted` は T-21-07 で撤去済みの変数であり、T-21-04 でパレットを slate に統一、**T-22-01 で `docs/04` §7.9 の semantic トークン（補助 = `--color-fg-muted`。値は同一）に置き換えた** |
// | 🔴 `margin-top: 1rem` | `mt-4` | **`SECONDARY_LINK_STACKED_CLASSES` だけ**が持つ |

// 🔴 高さ（36px）と状態（hover / focus-visible）の出所は 1 つである（`./control-classes.ts` /
//    `./state-classes.ts`）。**ここで px や色を書き起こさない。**
import { cn } from './cn.js';
import { CONTROL_HEIGHT_CLASSES } from './control-classes.js';
import { FOCUS_RING_CLASSES, TRANSITION_CLASSES } from './state-classes.js';

/**
 * 副次的な導線の見た目（**間隔を持たない**）。
 *
 * 🔴 T-22-01: **共通のフォーカスリングを含む**（`docs/04` §7.10「全プリミティブで同一」）。
 *    この定数は `<Link>` / `<a>` / `<button type="button">` の 3 種に当たり（下の 🔴）、
 *    **リングが無いと「キャンセル」「一覧へ戻る」をキーボードで辿れない**（`VIEWER` 以外の
 *    全ロールの日常。§7 の既定採用理由の表）。語の意味は `./state-classes.ts` が一次資料。
 *
 * 🔴 **横に並べる文脈ではこちらを使う** —— `flex items-center` の操作行、`gap-*` を持つ
 *    ナビゲーション、文中に置くリンク。間隔は器（`gap-*` / `mb-*`）が決める。
 */
export const SECONDARY_LINK_CLASSES =
  'inline-block text-body text-fg-muted outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2';

/**
 * 縦に積む文脈用（`SECONDARY_LINK_CLASSES` + 上マージン）。旧 `.ses-secondary-link` と同値。
 *
 * 🔴 **直前の要素との間隔がここにしか無い場所でだけ使う** —— フォームの送信ボタンの下に
 *    置く「サインインへ戻る」など。器が `gap-*` を持つなら `SECONDARY_LINK_CLASSES` を使う
 *    （両方あると間隔が二重になる）。
 */
export const SECONDARY_LINK_STACKED_CLASSES = `mt-4 ${SECONDARY_LINK_CLASSES}`;


/**
 * **輪郭ボタンとして描く secondary なリンク**（36px）。✅ **2026-10-14 に足した。**
 *
 * 🔴 **なぜ `SECONDARY_LINK_CLASSES`（文字リンク）と別に要るのか**: 受領した定義書
 *    （`docs/design-system-projects.md` §1.8 / `docs/design-system-engineers.md` §2.4）は、
 *    副カラムの**下端の操作行**を「36px の輪郭ボタンを横に並べ、幅を等分する」形で定めている。
 *    文字リンクを並べると**押せる領域が語の長さぶんしか無く**、狭い画面で隣のリンクと
 *    接触する（`docs/04` §7.6 の「操作の的は最低 36px」）。
 * 🔴 **`Button` では描けない** —— `Button` は `<button>` 専用で `asChild` を持たない
 *    （`PRIMARY_LINK_CLASSES` が在るのと同じ理由）。**遷移する操作はリンクで描く。**
 * 🔴 **ここが唯一の実装である。** 面（白地 + 枠 `--color-border-strong`）と hover を画面側で
 *    組まない（`tests/static/ui-shadow-and-size.test.ts` / `ui-state-in-primitives.test.ts`）。
 * ⚠️ **幅は持たない**（`flex-1` / `w-full` は置かれる文脈が決める。このファイルの冒頭の
 *    「間隔を基底に入れない」と同じ理由）。
 */
export const SECONDARY_BUTTON_LINK_CLASSES = cn(
  `inline-flex shrink-0 items-center justify-center gap-2 truncate rounded-md border border-border-strong bg-bg px-4 text-body font-medium whitespace-nowrap text-fg ${CONTROL_HEIGHT_CLASSES.md}`,
  TRANSITION_CLASSES,
  'hover:bg-bg-subtle active:bg-bg-inset',
  FOCUS_RING_CLASSES,
);

/**
 * primary な導線（**リンクとして描く primary**）の見た目。SP-22 `T-22-05`。
 *
 * 🔴 **`Button`（`variant='primary'`）と同じトークンでなければならない**（§7.4: primary は
 *    ブランド藍 = 「いま進行中・次はあなたの番」）。`Button` は `<button>` 専用で `asChild` を
 *    持たないため、**遷移する primary（`PageHeader` のアクション）はリンクで描く**しかない。
 * 🔴 **リポジトリ内でここが唯一の primary リンクの見た目である**（`T-12-21` はこれを
 *    `apps/web/app/(main)/_shell/page-heading.tsx` の中に持っていた。部品を `packages/ui` へ
 *    移すのに合わせてここへ寄せた ＝ 同じ見た目のローカル実装を 2 つ作らない。SP-21 `T-21-02` ①）。
 * ⚠️ **配置（`fixed` / `md:static`）は含めない** —— 置かれる文脈が決める
 *    （`./link-classes.ts` の「間隔を基底に入れない」と同じ理由）。
 */
export const PRIMARY_LINK_CLASSES =
  'inline-flex h-10 shrink-0 items-center justify-center rounded-sm px-4 text-body font-medium whitespace-nowrap ' +
  'bg-brand text-brand-fg hover:bg-brand-hover active:bg-brand-active ' +
  'transition-colors duration-150 ease-out ' +
  'outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2';

/**
 * ✅ 2026-12-04: カード見出しの右端に置く文字の導線（「すべて見る」「スキル詳細を見る」「＋ 追加」）。
 *    人材詳細（`S-006`）の右カラムで使い、他の詳細画面のカード見出しでも同じ形で使えるようにした。
 *    🔴 色は藍（§3.3「現在地・primary の操作」ではなく、カード内の移動であることを文字の色だけで示す）。
 *    ボタンの面を持たない（primary を増やさない）。`<Link>` / `<a>` / `<button type="button">` のどれにも付けてよい。
 */
export const CARD_ACTION_LINK_CLASSES =
  'inline-flex items-center gap-1 rounded-xs text-cell font-medium text-brand hover:underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2';

/**
 * ✅ 2026-12-04: 行の中の本文をそのまま導線にするときの見た目（人材詳細の活動履歴の「○○に提案」→ 提案詳細）。
 *    色は本文のまま（藍にしない）で、hover で下線を出すだけ。
 */
export const INLINE_TEXT_LINK_CLASSES =
  'rounded-xs text-cell text-fg underline-offset-2 hover:underline outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2';
