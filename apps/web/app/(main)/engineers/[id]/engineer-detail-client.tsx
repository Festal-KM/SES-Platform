'use client';
// apps/web/app/(main)/engineers/[id]/engineer-detail-client.tsx
// ✅ 2026-12-04（宮田の指示「人材詳細ページの UI 改善」/ docs/04 §S-006 改訂 50）: `S-006` のうち状態を持つ 3 つ。
//
// 1. **タブ（2 本 = 基本情報 / 経歴。改訂 51）** —— 切替はクライアント側で行い、**ページを読み直さない**（読み直すと切替のたびに
//    `engineer.view` の監査ログが積まれる。`BR-27`）。URL のハッシュ（`#skills` など）で初期タブを選べ、右カラムの
//    「すべて見る」「スキル詳細を見る」はハッシュを変えるだけの `<a>` でタブを切り替える。
// 2. **その他の操作（三点リーダー）** —— 既存の画面への遷移だけ（`S-008` / `S-015`）。新しい操作を足さない。
// 3. **スキルシートのダウンロード** —— `S-008` と同じ #20（`lib/skill-sheets/download-client.ts`）。記録はサーバ側で済む。
//
// 🔴 権限の出し分けはサーバ（`page.tsx`）が決めて渡す。ここは渡されたものを描くだけ（グレーアウトで残さない）。
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CARD_ACTION_LINK_CLASSES, Icon, IconButton } from '@ses/ui';
import { DropdownMenu, Tabs, type DropdownMenuItems, type TabsItems } from '@ses/ui/client';
import { requestSkillSheetDownloadUrl } from '../../../../lib/skill-sheets/download-client';

// 🔴 `@ses/ui/client` を import してよいのは `'use client'` のファイルだけ（`ui-dependency-single-path.test.ts` ⑤）。
//    サーバ側の `page.tsx` が要る型はここから渡す。
export type { DropdownMenuItems, TabsItems } from '@ses/ui/client';

/** タブの値（= URL のハッシュ）。 */
export const ENGINEER_DETAIL_TABS = ['basic', 'careers'] as const;
export type EngineerDetailTab = (typeof ENGINEER_DETAIL_TABS)[number];

/** ✅ 2026-12-04（改訂 51）: 改訂 50 のタブのハッシュ（共有済みの URL）は基本情報タブで開く。 */
const LEGACY_HASHES: Readonly<Record<string, EngineerDetailTab>> = { skills: 'basic', proposals: 'basic', memos: 'basic', notes: 'basic' };

/** 上部の固定ヘッダーの高さ + 余白（px）。スクロール位置の補正だけに使う。 */
const TOP_BAR_OFFSET_PX = 72;

function isDetailTab(value: string): value is EngineerDetailTab {
  return (ENGINEER_DETAIL_TABS as readonly string[]).includes(value);
}

export function EngineerDetailTabs({
  items,
  initialTab,
  label,
}: {
  readonly items: TabsItems;
  readonly initialTab: EngineerDetailTab;
  readonly label: string;
}) {
  const [value, setValue] = useState<string>(initialTab);

  useEffect(() => {
    const fromHash = (scroll: boolean): void => {
      const raw = window.location.hash.slice(1);
      const hash = isDetailTab(raw) ? raw : LEGACY_HASHES[raw];
      if (hash === undefined) return;
      setValue(hash);
      // 狭い幅では右カラムがタブの下に積まれるので、切り替えた面が見える位置まで戻す。
      //    上部の固定ヘッダー（56px）に隠れないよう、その分だけ上に余らせる。
      const anchor = document.getElementById('engineer-detail-tabs');
      if (scroll && anchor !== null) {
        const top = anchor.getBoundingClientRect().top + window.scrollY - TOP_BAR_OFFSET_PX;
        if (top < window.scrollY) window.scrollTo({ top, behavior: 'smooth' });
      }
    };
    fromHash(false);
    const onHashChange = (): void => fromHash(true);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return (
    <div id="engineer-detail-tabs">
      <Tabs
        items={items}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          // 履歴を増やさずにハッシュだけ合わせる（再読込・共有で同じタブが開く）。
          window.history.replaceState(null, '', `#${next}`);
        }}
        label={label}
        scrollable
        transparent
        data-testid="engineer-detail-tabs"
      />
    </div>
  );
}

export function EngineerDetailMoreMenu({ items, label }: { readonly items: DropdownMenuItems; readonly label: string }) {
  return (
    <DropdownMenu
      items={items}
      linkComponent={Link}
      trigger={
        <IconButton
          type="button"
          variant="secondary"
          icon={<Icon name="more-horizontal" size="sm" />}
          aria-label={label}
          title={label}
          data-testid="engineer-detail-more-trigger"
        />
      }
      data-testid="engineer-detail-more-menu"
    />
  );
}

export function SkillSheetDownloadButton({
  skillSheetId,
  label,
  submittingLabel,
  errorLabel,
}: {
  readonly skillSheetId: string;
  readonly label: string;
  readonly submittingLabel: string;
  readonly errorLabel: string;
}) {
  const [phase, setPhase] = useState<'idle' | 'submitting' | 'error'>('idle');
  return (
    <span className="inline-flex flex-col items-end gap-1">
      {/* 文字の導線にする（カードの幅を版の情報に残す）。押すと #20 で URL を発行してから遷移する。 */}
      <button
        type="button"
        className={CARD_ACTION_LINK_CLASSES}
        disabled={phase === 'submitting'}
        onClick={() => {
          setPhase('submitting');
          void requestSkillSheetDownloadUrl(skillSheetId).then((url) => {
            if (url === null) {
              setPhase('error');
              return;
            }
            setPhase('idle');
            window.location.assign(url);
          });
        }}
        data-testid={`engineer-detail-file-download-${skillSheetId}`}
      >
        {phase === 'submitting' ? submittingLabel : label}
      </button>
      {phase === 'error' ? (
        <span role="alert" className="text-xs text-danger">
          {errorLabel}
        </span>
      ) : null}
    </span>
  );
}
