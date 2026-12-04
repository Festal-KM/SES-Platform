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
// ✅ 2026-12-04（宮田の指示「アップロード時に『スキルシートの内容に基づいて、経歴をアップデートしますか？』という案内をつけて。
//    はいの場合、アップロードとともに経歴タブの内容をアップデートする」）:
//    文字を読める形式（Excel・Word・PDF）を選ぶと、アップロードの前に確認を出す。「はい」なら
//    ①ブラウザの中で文字を取り出し（`lib/ai-intake/file-text.ts`）経歴の行を読み（`career-rows.ts`）
//    ②アップロードし ③成功したら #16 で経歴を置き換える（`careersAfterSheetImport`: 同じ期間は書き換え・他は追加・消さない）。
//    🔴 中身はサーバにも AI にも送らない。🔴 アップロードが失敗したら経歴も変えない。
//    🔴 他のセクションを編集中は「はい」を押せない（保存がその編集を閉じてしまうため）。
import { useMemo, useRef, useState, useTransition, type DragEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { t } from '@ses/i18n';
import { Badge, Button, CARD_ACTION_LINK_CLASSES, Icon, cn } from '@ses/ui';
import { Dialog } from '@ses/ui/client';
import { careerRowsFromSheetText, type SheetCareerRow } from '../../../../lib/ai-intake/career-rows';
import { extractTextFromFile, intakeFileKind } from '../../../../lib/ai-intake/file-text';
import type { CareerRowView } from '../../../../lib/engineers/careers';
import type { EngineerSkillSheetItem } from '../../../../lib/engineers/detail-profile';
import { careersAfterSheetImport } from '../../../../lib/engineers/detail-edit-payload';
import { SKILL_SHEET_CONTENT_TYPES } from '../../../../lib/skill-sheets/schemas';
import { skillSheetUploadErrorKind, uploadSkillSheet } from '../../../../lib/skill-sheets/upload-client';
import { toEngineerFormCareer } from '../_form/career-values';
import { SkillSheetDownloadButton } from './engineer-detail-client';
import { useEngineerEdit } from './engineer-detail-edit';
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
  careers,
  skillNames,
  currentMonth,
}: {
  readonly engineerId: string;
  readonly items: readonly EngineerSkillSheetItem[];
  readonly manageHref: string;
  readonly canManage: boolean;
  readonly canDownload: boolean;
  /** 登録済みの経歴（「はい」のときの反映先）。 */
  readonly careers: readonly CareerRowView[];
  /** 使用技術の読み取りに使う技術名の辞書（編集できないときは空）。 */
  readonly skillNames: readonly string[];
  /** JST の `YYYY-MM`。 */
  readonly currentMonth: string;
}) {
  const router = useRouter();
  const session = useEngineerEdit();
  const stored = useMemo(() => careers.map(toEngineerFormCareer), [careers]);
  // 経歴の更新を尋ねている間のファイル。
  const [asking, setAsking] = useState<File | null>(null);
  const [, startRefresh] = useTransition();
  const [phase, setPhase] = useState<Phase>('idle');
  const [message, setMessage] = useState('');
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const sending = useRef(false);

  /** ファイルを選んだ・落とした。文字を読める形式で経歴を直せるなら、先に経歴の更新を尋ねる。 */
  function pick(file: File | undefined): void {
    if (file === undefined || sending.current) return;
    if (!(SKILL_SHEET_CONTENT_TYPES as readonly string[]).includes(file.type)) {
      setPhase('error');
      setMessage(t('engineers.detail.files.unsupported'));
      if (inputRef.current !== null) inputRef.current.value = '';
      return;
    }
    const kind = intakeFileKind(file.name);
    if (session.canEdit && (kind === 'XLSX' || kind === 'DOCX' || kind === 'PDF')) {
      setAsking(file);
      return;
    }
    void upload(file, false);
  }

  async function readCareers(file: File): Promise<readonly SheetCareerRow[]> {
    try {
      const outcome = await extractTextFromFile(file);
      return outcome.ok ? careerRowsFromSheetText(outcome.text, currentMonth, skillNames) : [];
    } catch {
      return [];
    }
  }

  async function upload(file: File, updateCareers: boolean): Promise<void> {
    if (sending.current) return;
    setAsking(null);
    sending.current = true;
    setPhase('uploading');
    setMessage('');
    try {
      // 読み取りはアップロードの前（読めなくてもアップロードは続ける）。
      const rows = updateCareers ? await readCareers(file) : [];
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
      if (!updateCareers) {
        setMessage(t('skillSheets.upload.done'));
        startRefresh(() => router.refresh());
        return;
      }
      setMessage(await applyCareers(rows));
    } catch {
      setPhase('error');
      setMessage(t('skillSheets.upload.error'));
    } finally {
      sending.current = false;
      if (inputRef.current !== null) inputRef.current.value = '';
    }
  }

  /** 読んだ経歴を #16 で反映し、結果の文言を返す。 */
  async function applyCareers(rows: readonly SheetCareerRow[]): Promise<string> {
    if (rows.length === 0) {
      startRefresh(() => router.refresh());
      return t('engineers.detail.files.careerResult.none');
    }
    const result = careersAfterSheetImport(stored, rows);
    if (result.added === 0 && result.updated === 0) {
      startRefresh(() => router.refresh());
      return t('engineers.detail.files.careerResult.same');
    }
    // 🔴 保存の後の再読み込みは `session.save` が行う（スキルシートの一覧も一緒に新しくなる）。
    const ok = await session.save({ careers: result.careers });
    if (!ok) {
      session.setError('');
      startRefresh(() => router.refresh());
      return t('engineers.detail.files.careerResult.failed');
    }
    return t('engineers.detail.files.careerResult.updated').replace('{added}', String(result.added)).replace('{updated}', String(result.updated));
  }

  function onDrop(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setDragging(false);
    pick(event.dataTransfer.files[0]);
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
                {/* 結果の文言は形式の案内と入れ替える（カードの高さは基本情報に揃えているので、行を増やすと版の一覧が隠れる）。 */}
                {message === '' ? (
                  <span className="text-xs text-fg-muted">{t('engineers.detail.files.formats')}</span>
                ) : (
                  <span role={phase === 'error' ? 'alert' : 'status'} className={cn('text-xs', phase === 'error' ? 'text-danger' : 'text-fg')} data-testid="engineer-detail-skill-sheet-status">
                    {message}
                  </span>
                )}
              </span>
            </span>
            <input
              ref={inputRef}
              type="file"
              accept={SKILL_SHEET_CONTENT_TYPES.join(',')}
              className="sr-only"
              aria-label={t('skillSheets.upload.fileLabel')}
              onChange={(event) => pick(event.currentTarget.files?.[0])}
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

      <Dialog
        open={asking !== null}
        onOpenChange={(next) => {
          if (!next) {
            setAsking(null);
            if (inputRef.current !== null) inputRef.current.value = '';
          }
        }}
        title={t('engineers.detail.files.careerPrompt.title')}
        body={t('engineers.detail.files.careerPrompt.body')}
        field={
          session.active === null ? undefined : (
            <p role="alert" className="m-0 text-cell text-warning" data-testid="engineer-detail-skill-sheet-career-busy">
              {t('engineers.detail.files.careerPrompt.busy')}
            </p>
          )
        }
        cancelLabel={t('engineers.detail.edit.cancel')}
        data-testid="engineer-detail-skill-sheet-career-dialog"
        confirm={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                if (asking !== null) void upload(asking, false);
              }}
              data-testid="engineer-detail-skill-sheet-career-no"
            >
              {t('engineers.detail.files.careerPrompt.no')}
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={session.active !== null}
              onClick={() => {
                if (asking !== null) void upload(asking, true);
              }}
              data-testid="engineer-detail-skill-sheet-career-yes"
            >
              {t('engineers.detail.files.careerPrompt.yes')}
            </Button>
          </>
        }
      />
    </SectionCard>
  );
}
