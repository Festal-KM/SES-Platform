'use client';
// apps/web/app/(main)/engineers/[id]/engineer-detail-skill-sheets.tsx
// ✅ 2026-12-04（docs/04 §S-006 改訂 52。宮田の指示「スキルシートのアップローダーもない」）:
//    右カラムのスキルシート。直近の版（3 件）と、**その場で新しい版を追加するアップローダー**。
//
// 🔴 アップロードは `S-008` と同じ経路（`lib/skill-sheets/upload-client.ts`: 署名 #18 → 転送 → 確定 #19）。
//    ウイルス検査が `CLEAN` になるまで共有・ダウンロードできない（`CLAUDE.md` §3.4。版は「検査中」で並ぶ）。
//    失敗の文言の出し分けも `S-008` と同じ（`skillSheetUploadErrorKind`）。
// 🔴 版の切替・削除・メモ・中身の閲覧は `S-008`（「版の管理」）に残す（ここで重ねて持たない）。
// 🔴 アップロード・ダウンロードの導線は `SKILL_SHEET_MANAGER_ROLES` / `canDownloadSkillSheet` と同じロールだけ（`VIEWER` は無し）。
import { useRef, useState, useTransition, type DragEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { t } from '@ses/i18n';
import { Badge, Button, CARD_ACTION_LINK_CLASSES, Icon, cn } from '@ses/ui';
import type { EngineerSkillSheetItem } from '../../../../lib/engineers/detail-profile';
import { SKILL_SHEET_CONTENT_TYPES } from '../../../../lib/skill-sheets/schemas';
import { skillSheetUploadErrorKind, uploadSkillSheet } from '../../../../lib/skill-sheets/upload-client';
import { SkillSheetDownloadButton } from './engineer-detail-client';
import { SectionCard } from './section-card';

type Phase = 'idle' | 'uploading' | 'done' | 'error';

function uploadErrorText(code: string | null): string {
  switch (skillSheetUploadErrorKind(code)) {
    case 'TOO_LARGE':
      return t('skillSheets.upload.errorTooLarge');
    case 'QUOTA':
      return t('skillSheets.upload.errorQuota');
    case 'TRANSFER':
      return t('skillSheets.upload.errorTransfer');
    default:
      return t('skillSheets.upload.error');
  }
}

export function EngineerSkillSheetsCard({
  engineerId,
  items,
  manageHref,
  canManage,
  canDownload,
}: {
  readonly engineerId: string;
  readonly items: readonly EngineerSkillSheetItem[];
  readonly manageHref: string;
  readonly canManage: boolean;
  readonly canDownload: boolean;
}) {
  const router = useRouter();
  const [, startRefresh] = useTransition();
  const [phase, setPhase] = useState<Phase>('idle');
  const [message, setMessage] = useState('');
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const sending = useRef(false);

  async function upload(file: File | undefined): Promise<void> {
    if (file === undefined || sending.current) return;
    if (!(SKILL_SHEET_CONTENT_TYPES as readonly string[]).includes(file.type)) {
      setPhase('error');
      setMessage(t('engineers.detail.files.unsupported'));
      return;
    }
    sending.current = true;
    setPhase('uploading');
    setMessage('');
    try {
      const outcome = await uploadSkillSheet(
        { engineerId, fileName: file.name, contentType: file.type, byteSize: file.size, note: null, body: file },
        { fetch: globalThis.fetch.bind(globalThis) },
      );
      if (!outcome.ok) {
        setPhase('error');
        setMessage(uploadErrorText(outcome.code));
        return;
      }
      setPhase('done');
      setMessage(t('skillSheets.upload.done'));
      startRefresh(() => router.refresh());
    } catch {
      setPhase('error');
      setMessage(t('skillSheets.upload.error'));
    } finally {
      sending.current = false;
      if (inputRef.current !== null) inputRef.current.value = '';
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setDragging(false);
    void upload(event.dataTransfer.files[0]);
  }

  return (
    <SectionCard
      title={t('engineers.detail.card.files')}
      action={
        <Link className={CARD_ACTION_LINK_CLASSES} href={manageHref} data-testid="engineer-detail-skill-sheets-link">
          {t('engineers.detail.link.manageFiles')}
        </Link>
      }
      section="skill-sheets"
      className="flex flex-col lg:h-(--detail-sheet-height)"
      bodyClassName="flex min-h-0 flex-1 flex-col gap-3"
    >
      {canManage ? (
        <div className="flex shrink-0 flex-col gap-1">
          <div
            data-testid="engineer-detail-skill-sheet-dropzone"
            data-dragging={dragging ? 'true' : undefined}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn('flex flex-col items-start gap-2 rounded-md border border-dashed px-3 py-3', dragging ? 'border-brand bg-brand-bg' : 'border-border-strong bg-bg-subtle')}
          >
            {/* 右カラムは狭いので、説明（上）→ ボタン（下）に積む（ドロップでも追加できる）。 */}
            <span className="flex items-start gap-2">
              <Icon name="upload" className="mt-1 shrink-0 text-fg-muted" />
              <span className="flex min-w-0 flex-col">
                <span className="text-cell font-semibold text-fg">{t('engineers.detail.files.add')}</span>
                <span className="text-xs text-fg-muted">{t('engineers.detail.files.formats')}</span>
              </span>
            </span>
            <input
              ref={inputRef}
              type="file"
              accept={SKILL_SHEET_CONTENT_TYPES.join(',')}
              className="sr-only"
              aria-label={t('skillSheets.upload.fileLabel')}
              onChange={(event) => void upload(event.currentTarget.files?.[0])}
              data-testid="engineer-detail-skill-sheet-file"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={phase === 'uploading'}
              aria-busy={phase === 'uploading'}
              onClick={() => inputRef.current?.click()}
              data-testid="engineer-detail-skill-sheet-select"
            >
              {phase === 'uploading' ? t('skillSheets.upload.submitting') : t('skillSheets.upload.fileLabel')}
            </Button>
          </div>
          {message === '' ? null : (
            <p role={phase === 'error' ? 'alert' : 'status'} className={cn('m-0 text-xs', phase === 'error' ? 'text-danger' : 'text-fg-muted')} data-testid="engineer-detail-skill-sheet-status">
              {message}
            </p>
          )}
        </div>
      ) : null}

      {items.length === 0 ? (
        <p className="m-0 text-body text-fg-muted" data-testid="engineer-detail-skill-sheets-lead">
          {t('engineers.detail.empty.files')}
        </p>
      ) : (
        <ul className="m-0 flex min-h-0 list-none flex-col overflow-y-auto p-0">
          {items.map((item) => (
            <li key={item.id} className="flex items-start gap-3 border-b border-border-row py-2 last:border-b-0" data-testid={`engineer-detail-file-${item.id}`}>
              <span className="flex h-8 w-11 shrink-0 items-center justify-center rounded-xs border border-border bg-bg-subtle text-micro font-semibold text-fg-muted">
                {item.format}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <p className="m-0 flex flex-wrap items-center gap-2 text-body font-medium text-fg">
                    {item.title}
                    {item.isLatest ? <Badge variant="success">{t('skillSheets.versions.latestBadge')}</Badge> : null}
                  </p>
                  {/* 🔴 ダウンロードは `CLEAN` かつ `VIEWER` でないときだけ描く（`F-011 AC-1` / `F-012 AC-3`）。 */}
                  {canDownload && item.scanStatus === 'CLEAN' ? (
                    <SkillSheetDownloadButton
                      skillSheetId={item.id}
                      label={t('skillSheets.actions.download')}
                      submittingLabel={t('skillSheets.actions.downloadSubmitting')}
                      errorLabel={t('engineers.detail.files.downloadError')}
                    />
                  ) : null}
                </div>
                <p className={cn('m-0 mt-1 text-xs', item.scanStatus === 'CLEAN' ? 'text-fg-muted' : item.scanStatus === 'INFECTED' ? 'text-danger' : 'text-warning')}>
                  {item.size} ・ {item.uploadedOn} ・ {item.scanLabel}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
