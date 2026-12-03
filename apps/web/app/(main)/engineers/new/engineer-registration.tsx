'use client';
// apps/web/app/(main)/engineers/new/engineer-registration.tsx
// ✅ 2026-12-03（宮田の指示）: 人材の登録を「AI で自動入力 / 手動で入力」の 2 通りにする。
//    参考 UI: 左に方法の切り替えと「① 情報の取り込み」（テキストの貼り付け / ファイル）、
//    右に「② 人材情報（AI 解析結果の確認・編集）」、上に「基本情報の入力 → 内容の確認 → 登録完了」の帯。
//    流れは「貼り付け（またはファイル）→ 解析してフォームに反映 → 右で微修正 → 確認画面 → 登録」。
//
// 🔴 **元の文章・ファイルの中身はブラウザの中だけで読む**（`lib/ai-intake/engineer-intake.ts` /
//    `file-text.ts`）。AI（`POST /api/ai-intake`）に送るのは辞書と一致した技術名だけ（`CLAUDE.md` §3.2）。
// 🔴 **反映は空の欄だけ**（手で入れた値を上書きしない。`EngineerForm` の `intake`）。
// 🔴 読み取りに使ったファイルは、登録と同時にスキルシートの 1 版目として保存する（既存の経路・ウイルス検査つき）。
import { useCallback, useRef, useState, type DragEvent } from 'react';
import { t } from '@ses/i18n';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Icon, Skeleton, Textarea, cn } from '@ses/ui';
import { Tabs } from '@ses/ui/client';
import { engineerIntakeFromText, jstToday } from '../../../../lib/ai-intake/engineer-intake';
import { extractTextFromFile, INTAKE_FILE_ACCEPT, INTAKE_TEXT_MAX_LENGTH, type FileTextOutcome } from '../../../../lib/ai-intake/file-text';
import {
  EngineerForm,
  type EngineerFormProps,
  type EngineerFormSkill,
  type EngineerFormStage,
  type EngineerIntakeApply,
} from '../_form/engineer-form';

type Mode = 'AI' | 'MANUAL';
type SourceTab = 'TEXT' | 'FILE';
type FileErrorReason = Extract<FileTextOutcome, { ok: false }>['reason'];

const FILE_ERROR_KEYS = {
  UNSUPPORTED: 'engineers.intake.file.error.UNSUPPORTED',
  LEGACY_OFFICE: 'engineers.intake.file.error.LEGACY_OFFICE',
  TOO_LARGE: 'engineers.intake.file.error.TOO_LARGE',
  EMPTY: 'engineers.intake.file.error.EMPTY',
  BROKEN: 'engineers.intake.file.error.BROKEN',
} as const satisfies Record<FileErrorReason, string>;

export type EngineerRegistrationProps = Omit<
  EngineerFormProps,
  'mode' | 'engineerId' | 'intake' | 'pendingSkillSheet' | 'confirmStep' | 'onStageChange'
>;

/** 技術名の AI 確認（既存の `POST /api/ai-intake`）。使えなければ `null`（辞書の一致をそのまま使う）。 */
async function confirmSkillsWithAi(skills: readonly string[]): Promise<readonly string[] | null> {
  try {
    const response = await fetch('/api/ai-intake', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'ENGINEER', skills }),
    });
    if (!response.ok) return null;
    const { runId } = (await response.json()) as { runId: string };
    // 長く待たせない（約 12 秒で諦め、辞書の一致をそのまま使う）。
    for (let attempt = 0; attempt < 12; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const poll = await fetch(`/api/ai-intake?runId=${encodeURIComponent(runId)}`, { cache: 'no-store' });
      if (!poll.ok) return null;
      const result = (await poll.json()) as { status: 'PENDING' | 'COMPLETED' | 'FAILED'; skills?: string[] };
      if (result.status === 'FAILED') return null;
      if (result.status === 'COMPLETED') return result.skills ?? [];
    }
    return null;
  } catch {
    return null;
  }
}

function StageBar({ stage }: { readonly stage: EngineerFormStage }) {
  const steps = [
    { key: 'input', label: t('engineers.intake.step.input'), icon: 'pencil' },
    { key: 'confirm', label: t('engineers.intake.step.confirm'), icon: 'circle-check' },
    { key: 'done', label: t('engineers.intake.step.done'), icon: 'circle-check' },
  ] as const;
  const current = stage === 'confirm' ? 1 : 0;
  return (
    <ol className="m-0 flex list-none flex-wrap items-center gap-1 rounded-full border border-border bg-bg p-1" aria-label={t('engineers.intake.steps.label')} data-testid="engineer-registration-steps">
      {steps.map((step, index) => (
        <li
          key={step.key}
          aria-current={index === current ? 'step' : undefined}
          data-state={index < current ? 'DONE' : index === current ? 'CURRENT' : 'TODO'}
          className={cn(
            'flex items-center gap-2 rounded-full px-4 py-1.5 text-cell',
            index === current ? 'bg-brand font-semibold text-fg-on-brand' : 'text-fg-muted',
          )}
        >
          <Icon name={index < current ? 'circle-check' : step.icon} size="sm" />
          {step.label}
        </li>
      ))}
    </ol>
  );
}

export function EngineerRegistration(props: EngineerRegistrationProps) {
  const [mode, setMode] = useState<Mode>('AI');
  const [tab, setTab] = useState<SourceTab>('TEXT');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileReading, setFileReading] = useState(false);
  const [fileError, setFileError] = useState<FileErrorReason | null>(null);
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [apply, setApply] = useState<EngineerIntakeApply | null>(null);
  const [stage, setStage] = useState<EngineerFormStage>('input');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const onStageChange = useCallback((next: EngineerFormStage) => setStage(next), []);

  async function pickFile(picked: File | null): Promise<void> {
    if (picked === null) return;
    setFileError(null);
    setFileNotice(null);
    setFileReading(true);
    const outcome = await extractTextFromFile(picked);
    setFileReading(false);
    if (fileInputRef.current !== null) fileInputRef.current.value = '';
    if (!outcome.ok) {
      setFileError(outcome.reason);
      return;
    }
    setFile(picked);
    setText(outcome.text);
    setTab('TEXT');
    setFileNotice(
      t('engineers.intake.fileLoaded').replace('{name}', picked.name) + (outcome.truncated ? ` ${t('engineers.intake.file.truncated')}` : ''),
    );
  }

  function onDrop(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setDragging(false);
    void pickFile(event.dataTransfer.files.item(0));
  }

  async function analyze(): Promise<void> {
    if (busy || text.trim() === '') return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const dictionaryNames = props.skillDictionary.map((entry) => entry.name);
      const result = engineerIntakeFromText(text, jstToday(), dictionaryNames);
      if (Object.keys(result.values).length === 0 && result.skillNames.length === 0) {
        setError(t('engineers.intake.nothingRead'));
        return;
      }
      let names = result.skillNames;
      let skillCheckUnavailable = false;
      if (names.length > 0) {
        const confirmed = await confirmSkillsWithAi(names);
        if (confirmed === null) skillCheckUnavailable = true;
        else {
          const kept = new Set(confirmed.map((name) => name.normalize('NFKC').trim()));
          names = names.filter((name) => kept.has(name.normalize('NFKC').trim()));
        }
      }
      const byName = new Map(props.skillDictionary.map((entry) => [entry.name.normalize('NFKC').trim(), entry]));
      const skills: EngineerFormSkill[] = [];
      for (const name of names) {
        const entry = byName.get(name.normalize('NFKC').trim());
        if (entry === undefined) continue;
        const years = result.skillYears[name.normalize('NFKC').trim().toLowerCase()];
        skills.push({ skillId: entry.id, name: entry.name, yearsOfExperience: years === undefined ? '' : String(years), level: '' });
      }
      setApply((current) => ({
        seq: (current?.seq ?? 0) + 1,
        values: result.values,
        skills,
        ageText: result.ageText,
        skillCheckUnavailable,
      }));
      setNotice(t('engineers.intake.applied'));
    } finally {
      setBusy(false);
    }
  }

  const modeCard = (value: Mode, icon: 'sparkles' | 'pencil', title: string, body: string) => (
    <button
      type="button"
      aria-pressed={mode === value}
      onClick={() => setMode(value)}
      data-testid={`engineer-registration-mode-${value.toLowerCase()}`}
      className={cn(
        'flex min-w-0 flex-1 items-center gap-3 rounded-md border bg-bg p-3 text-left',
        mode === value ? 'border-brand ring-1 ring-brand' : 'border-border',
      )}
    >
      <span
        aria-hidden="true"
        className={cn('size-4 shrink-0 rounded-full border-2', mode === value ? 'border-brand bg-brand ring-2 ring-inset ring-bg' : 'border-border-strong')}
      />
      <Icon name={icon} size="sm" className={mode === value ? 'text-brand' : 'text-fg-muted'} />
      <span className="flex min-w-0 flex-col">
        <span className={cn('text-body font-semibold', mode === value ? 'text-brand' : 'text-fg')}>{title}</span>
        <span className="text-xs text-fg-muted">{body}</span>
      </span>
    </button>
  );

  const textPane = (
    <div className="flex flex-col gap-3">
      <Textarea
        aria-label={t('engineers.intake.text.label')}
        placeholder={t('engineers.intake.textPlaceholder')}
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={12}
        maxLength={INTAKE_TEXT_MAX_LENGTH}
        data-testid="intake-text"
      />
      <p className="m-0 text-right text-xs text-fg-muted tabular-nums">
        {t('engineers.intake.charCount').replace('{count}', text.length.toLocaleString('ja-JP')).replace('{max}', INTAKE_TEXT_MAX_LENGTH.toLocaleString('ja-JP'))}
      </p>
      {fileNotice !== null ? <p className="m-0 text-cell text-fg-muted" data-testid="engineer-intake-file-loaded">{fileNotice}</p> : null}
      <Button type="button" onClick={() => void analyze()} disabled={busy || text.trim() === ''} data-testid="intake-analyze">
        <Icon name="sparkles" size="sm" />
        {busy ? t('engineers.intake.analyzing') : t('engineers.intake.analyzeToForm')}
      </Button>
      {busy ? <div role="status"><Skeleton lines={2} className="motion-reduce:animate-none" /></div> : null}
      {error !== null ? <p role="alert" className="m-0 text-body text-danger">{error}</p> : null}
      {notice !== null ? <p role="status" className="m-0 text-cell text-success" data-testid="engineer-intake-applied">{notice}</p> : null}
      <p className="m-0 text-xs text-fg-muted">{t('engineers.intake.privacy')}</p>
    </div>
  );

  const filePane = (
    <div className="flex flex-col gap-3">
      <div
        data-testid="engineer-intake-dropzone"
        data-dragging={dragging ? 'true' : undefined}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'flex flex-col items-center gap-2 rounded-md border border-dashed p-6 text-center',
          dragging ? 'border-brand bg-brand-bg' : 'border-border-strong bg-bg-subtle',
        )}
      >
        <Icon name="file-text" size="lg" className="text-fg-muted" />
        <p className="m-0 text-body font-semibold text-fg">{t('engineers.intake.fileTitle')}</p>
        <p className="m-0 text-xs text-fg-muted">{t('engineers.intake.fileFormats')}</p>
        <input
          ref={fileInputRef}
          type="file"
          accept={INTAKE_FILE_ACCEPT}
          className="sr-only"
          aria-label={t('engineers.intake.file.label')}
          onChange={(event) => void pickFile(event.target.files?.item(0) ?? null)}
          data-testid="engineer-intake-file"
        />
        <Button type="button" variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()} disabled={fileReading}>
          {fileReading ? t('engineers.intake.file.reading') : t('engineers.intake.fileSelect')}
        </Button>
      </div>
      {fileError !== null ? <p role="alert" className="m-0 text-body text-danger" data-testid="engineer-intake-file-error">{t(FILE_ERROR_KEYS[fileError])}</p> : null}
      {file !== null ? <p className="m-0 break-all text-cell text-fg-muted">{t('engineers.intake.attachPending').replace('{name}', file.name)}</p> : null}
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-center">
        <StageBar stage={stage} />
      </div>
      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <div className={cn('flex w-full flex-col gap-4 xl:shrink-0', mode === 'AI' ? 'xl:w-96' : 'xl:w-80', stage === 'confirm' ? 'hidden xl:hidden' : null)}>
          <div className="flex gap-2" data-testid="engineer-registration-mode">
            {modeCard('AI', 'sparkles', t('engineers.intake.mode.ai.title'), t('engineers.intake.mode.ai.body'))}
            {modeCard('MANUAL', 'pencil', t('engineers.intake.mode.manual.title'), t('engineers.intake.mode.manual.body'))}
          </div>
          {mode === 'AI' ? (
            <Card data-testid="intake-start">
              <CardHeader>
                <CardTitle>{t('engineers.intake.sourceStep')}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <Tabs
                  label={t('engineers.intake.sourceStep')}
                  value={tab}
                  onValueChange={(value) => setTab(value === 'FILE' ? 'FILE' : 'TEXT')}
                  transparent
                  items={[
                    { value: 'TEXT', label: t('engineers.intake.tab.text'), icon: 'message-square', content: textPane, testId: 'engineer-intake-tab-text' },
                    { value: 'FILE', label: t('engineers.intake.tab.file'), icon: 'upload', content: filePane, testId: 'engineer-intake-tab-file' },
                  ]}
                />
                {tab === 'TEXT' ? (
                  <div className="flex flex-col gap-2">
                    <p className="m-0 text-cell text-fg-muted">{t('engineers.intake.orFile')}</p>
                    {filePane}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>
        <Card className="min-w-0 flex-1">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>{mode === 'AI' ? t('engineers.intake.formStep') : t('engineers.intake.formStepManual')}</CardTitle>
              {apply !== null && mode === 'AI' ? (
                <Badge variant="success" data-testid="engineer-intake-analyzed">
                  <Icon name="check" size="sm" />
                  {t('engineers.intake.analyzed')}
                </Badge>
              ) : null}
            </div>
          </CardHeader>
          <CardContent>
            <EngineerForm
              {...props}
              mode="CREATE"
              engineerId={null}
              intake={apply}
              pendingSkillSheet={file}
              confirmStep
              onStageChange={onStageChange}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
