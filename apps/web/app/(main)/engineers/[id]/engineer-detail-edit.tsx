'use client';
// apps/web/app/(main)/engineers/[id]/engineer-detail-edit.tsx
// ✅ 2026-12-04（宮田の指示「人材詳細ページの編集機能に関する追加仕様」/ docs/04 §S-006 改訂 51）:
//    人材詳細の中で編集を完結させるための「編集の場」。
//
// 🔴 **編集の単位はセクション**（基本情報 / 稼働情報・営業条件 / 連絡先 / スキル / 経歴サマリ / 経歴 / メモ。改訂 52）。
//    スキルシートは右カラムで追加する（版の管理は `S-008`）。**同時に開けるのは 1 つだけ**。
//    未保存の変更がある単位から別の単位へ移る・ページから離れるときは確認ダイアログを挟む。
// 🔴 **保存は既存の `PATCH /api/engineers/{id}`（#16）だけ**を通す（部分更新。送った項目だけが変わる）。
//    権限・監査ログ（`engineer.update`。値ではなく項目名を残す）・検証は API 側のまま。
//    保存後は `router.refresh()` で読み直す（`S-007` から戻ったときと同じく `engineer.view` が 1 件記録される）。
// 🔴 二重送信は `useRef` の旗で止める（ボタンの `disabled` だけに頼らない —— Enter の連打を止められない）。
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { t } from '@ses/i18n';
import { Button, Icon, StatusBadge, type StatusBadgeState } from '@ses/ui';
import { Dialog, DropdownMenu, type DropdownMenuItems } from '@ses/ui/client';

/**
 * ✅ 2026-12-04（改訂 52。宮田の指示「セクションごとの編集でよい」）: 編集はセクション単位だけ。
 * ページ全体を編集する入口（ヘッダーの「編集」・「すべての項目を編集」）は置かない。
 */
export type EngineerEditUnit = 'basic' | 'conditions' | 'contact' | 'skills' | 'summary' | 'careers' | 'memos';

/** `PATCH /api/engineers/{id}`（#16）。失敗は例外（呼び出し側が文言を出す）。 */
export async function patchEngineer(id: string, patch: Readonly<Record<string, unknown>>): Promise<void> {
  const response = await fetch(`/api/engineers/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!response.ok) throw new Error(String(response.status));
}

type EditSession = {
  readonly engineerId: string;
  readonly canEdit: boolean;
  readonly active: EngineerEditUnit | null;
  /** 編集を始める（別の単位に未保存の変更があれば確認を挟む）。 */
  readonly begin: (unit: EngineerEditUnit) => void;
  /** 編集を閉じる（キャンセル・保存の後）。 */
  readonly end: () => void;
  /** 開いている単位に未保存の変更があるか（各単位が報告する）。 */
  readonly setDirty: (dirty: boolean) => void;
  /** 保存する（二重送信を止め、成功したら読み直す）。成功で `true`。 */
  readonly save: (patch: Readonly<Record<string, unknown>>) => Promise<boolean>;
  readonly saving: boolean;
  readonly error: string;
  readonly setError: (message: string) => void;
};

const EditSessionContext = createContext<EditSession | null>(null);

export function useEngineerEdit(): EditSession {
  const session = useContext(EditSessionContext);
  if (session === null) throw new Error('EngineerEditSession の外で使われました');
  return session;
}

/** リンクの押下を「このページからの移動」とみなすか（新しいタブ・同じページ内のハッシュは除く）。 */
function leavingHref(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const anchor = (event.target as Element | null)?.closest?.('a[href]');
  if (!(anchor instanceof HTMLAnchorElement) || anchor.target === '_blank' || anchor.hasAttribute('download')) return null;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return anchor.href;
  if (url.pathname === window.location.pathname && url.search === window.location.search) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

export function EngineerEditSession({
  engineerId,
  canEdit,
  children,
}: {
  readonly engineerId: string;
  readonly canEdit: boolean;
  readonly children: ReactNode;
}) {
  const router = useRouter();
  const [active, setActive] = useState<EngineerEditUnit | null>(null);
  const [dirty, setDirtyState] = useState(false);
  const [pendingUnit, setPendingUnit] = useState<EngineerEditUnit | null>(null);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [, startRefresh] = useTransition();
  const sending = useRef(false);

  const open = useCallback((unit: EngineerEditUnit | null) => {
    setActive(unit);
    setDirtyState(false);
    setError('');
  }, []);

  const begin = useCallback(
    (unit: EngineerEditUnit) => {
      if (!canEdit || sending.current) return;
      if (active !== null && active !== unit && dirty) {
        setPendingUnit(unit);
        return;
      }
      open(unit);
    },
    [active, canEdit, dirty, open],
  );

  const save = useCallback(
    async (patch: Readonly<Record<string, unknown>>): Promise<boolean> => {
      if (sending.current) return false;
      if (Object.keys(patch).length === 0) {
        open(null);
        return true;
      }
      sending.current = true;
      setSaving(true);
      setError('');
      try {
        await patchEngineer(engineerId, patch);
        open(null);
        startRefresh(() => router.refresh());
        return true;
      } catch {
        setError(t('engineers.detail.edit.failed'));
        return false;
      } finally {
        sending.current = false;
        setSaving(false);
      }
    },
    [engineerId, open, router],
  );

  // 🔴 未保存の変更がある間は、再読み込み・タブを閉じる（beforeunload）と、画面内のリンク（パンくず・
  //    サイドバー・三点リーダー）の両方で確認を挟む。ハッシュだけのリンク（タブの切替）は止めない。
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
    };
    const intercept = (event: MouseEvent): void => {
      const href = leavingHref(event);
      if (href === null) return;
      event.preventDefault();
      event.stopPropagation();
      setPendingHref(href);
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', intercept, true);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('click', intercept, true);
    };
  }, [dirty]);

  const value = useMemo<EditSession>(
    () => ({
      engineerId,
      canEdit,
      active,
      begin,
      end: () => open(null),
      setDirty: setDirtyState,
      save,
      saving,
      error,
      setError,
    }),
    [active, begin, canEdit, engineerId, error, open, save, saving],
  );

  return (
    <EditSessionContext.Provider value={value}>
      {children}
      <Dialog
        open={pendingUnit !== null || pendingHref !== null}
        onOpenChange={(next) => {
          if (!next) {
            setPendingUnit(null);
            setPendingHref(null);
          }
        }}
        title={t('engineers.detail.edit.discardTitle')}
        body={t(pendingHref === null ? 'engineers.detail.edit.discardBody' : 'engineers.detail.edit.discardLeaveBody')}
        cancelLabel={t('engineers.detail.edit.continue')}
        data-testid="engineer-detail-discard-dialog"
        confirm={
          <Button
            variant="primary"
            onClick={() => {
              const href = pendingHref;
              const unit = pendingUnit;
              setPendingHref(null);
              setPendingUnit(null);
              if (href !== null) {
                open(null);
                if (href.startsWith('http')) window.location.assign(href);
                else router.push(href);
                return;
              }
              open(unit);
            }}
            data-testid="engineer-detail-discard-confirm"
          >
            {t('engineers.detail.edit.discard')}
          </Button>
        }
      />
    </EditSessionContext.Provider>
  );
}

/** 未保存の変更を場に報告する（各単位が自分の下書きと元の値を比べて渡す）。 */
export function useReportDirty(unit: EngineerEditUnit, dirty: boolean): void {
  const { active, setDirty } = useEngineerEdit();
  useEffect(() => {
    if (active === unit) setDirty(dirty);
  }, [active, dirty, setDirty, unit]);
}

/** カード右上の「編集」（閲覧時）/「キャンセル」「保存」（編集時）。 */
export function EditActions({
  unit,
  formId,
  testIdPrefix,
}: {
  readonly unit: EngineerEditUnit;
  /** 保存ボタンが送る `<form>` の id。 */
  readonly formId: string;
  /** testid の接頭辞（`engineer-detail-${unit}`）。 */
  readonly testIdPrefix: `engineer-detail-${string}`;
}) {
  const session = useEngineerEdit();
  if (!session.canEdit) return null;
  if (session.active !== unit) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => session.begin(unit)}
        // 🔴 基本情報の「編集」は凍結済みの testid（`engineer-detail-edit-link`。旧ヘッダーの「編集」）を引き継ぐ。
        data-testid={unit === 'basic' ? 'engineer-detail-edit-link' : `${testIdPrefix}-edit`}
      >
        <Icon name="pencil" size="sm" />
        {t('engineers.detail.action.edit')}
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <Button type="button" variant="secondary" size="sm" disabled={session.saving} onClick={() => session.end()} data-testid={`${testIdPrefix}-cancel`}>
        {t('engineers.detail.edit.cancel')}
      </Button>
      <Button type="submit" form={formId} variant="primary" size="sm" disabled={session.saving} aria-busy={session.saving} data-testid={`${testIdPrefix}-save`}>
        {session.saving ? t('engineers.detail.edit.saving') : t('engineers.detail.edit.save')}
      </Button>
    </div>
  );
}

/** 保存できなかった理由（開いている単位の中にだけ出す）。 */
export function EditError({ unit }: { readonly unit: EngineerEditUnit }) {
  const session = useEngineerEdit();
  if (session.active !== unit || session.error === '') return null;
  return (
    <p role="alert" className="m-0 mb-3 text-cell text-danger" data-testid="engineer-detail-edit-error">
      {session.error}
    </p>
  );
}

/**
 * 稼働状況のバッジ。🔴 編集できるロールでは押すとメニューが開き、選ぶと `PATCH { availability }` を送る
 * （監査は #16 の `engineer.update`。項目名 `availability` が残る）。他の単位の編集中は変えさせない。
 */
export function AvailabilityMenu({
  availability,
  label,
  options,
}: {
  readonly availability: string;
  readonly label: string;
  readonly options: readonly { readonly value: string; readonly label: string }[];
}) {
  const session = useEngineerEdit();
  const router = useRouter();
  const [current, setCurrent] = useState(availability);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [, startRefresh] = useTransition();
  const sending = useRef(false);
  useEffect(() => setCurrent(availability), [availability]);

  const badge = (
    <StatusBadge
      dot
      entity="engineer"
      state={current as StatusBadgeState<'engineer'>}
      label={options.find((option) => option.value === current)?.label ?? label}
      data-testid="engineer-detail-headline-availability"
    />
  );
  if (!session.canEdit || options.length === 0) return badge;

  async function change(next: string): Promise<void> {
    if (next === current || sending.current) return;
    if (session.active !== null) {
      setMessage(t('engineers.detail.edit.busy'));
      return;
    }
    sending.current = true;
    setBusy(true);
    setMessage('');
    try {
      await patchEngineer(session.engineerId, { availability: next });
      setCurrent(next);
      startRefresh(() => router.refresh());
    } catch {
      setMessage(t('engineers.detail.status.failed'));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  const items = options.map((option) => ({
    kind: 'action' as const,
    label: option.label,
    selected: option.value === current,
    onSelect: () => void change(option.value),
  })) as unknown as DropdownMenuItems;

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <DropdownMenu
        align="start"
        items={items}
        trigger={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-auto gap-1 px-0"
            aria-label={t('engineers.detail.status.change')}
            aria-busy={busy}
            disabled={busy}
            data-testid="engineer-detail-status-trigger"
          >
            {badge}
            <Icon name="chevron-down" size="sm" />
          </Button>
        }
        data-testid="engineer-detail-status-menu"
      />
      {message === '' ? null : (
        <span role="alert" className="text-xs text-danger">
          {message}
        </span>
      )}
    </span>
  );
}
