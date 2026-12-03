'use client';
// apps/web/app/(main)/engineers/new/engineer-registration.tsx
// ✅ 2026-12-03（宮田の指示「人材登録画面の UI 改善指示」と参考 UI）: 自社人材の登録画面。
//
//   ┌ 人材の登録 ───────────── [基本情報の入力 → 内容の確認 → 登録完了] ┐
//   │ [AI で自動入力][手動で入力]                                          │
//   │ ① 情報の取り込み（左・独立スクロール） │ ② 人材情報（右・項目を横に並べる）│
//   └──────────────── 固定のアクションバー（状況 ｜ キャンセル・確認画面へ）┘
//
// 🔴 **原文・ファイルの中身はブラウザの中だけで読む**（`lib/ai-intake/engineer-intake.ts` / `file-text.ts`）。
//    AI（`POST /api/ai-intake`）に送るのは辞書と一致した技術名だけ（`CLAUDE.md` §3.2）。
// 🔴 **入力済みの値を無断で上書きしない**（`lib/ai-intake/merge.ts`）。違う値は「候補」として要確認に出す。
// 🔴 送信先・検証は既存のまま（`POST /api/engineers` + `toRequestBody` / `validateCareers`）。
//    ファイルは登録後に既存の経路（`uploadSkillSheet`。ウイルス検査つき）で 1 版ずつ保存する。
// 🔴 「下書き保存」は置かない（保存先が無い。押して何も起きないボタンを作らない。UI_GUIDELINES §7）。
// 🔴 右カラムの項目の並びは**右カラム自身の幅**（コンテナクエリ `@container`）で 2〜4 列に変える
//    （AI / 手動で右カラムの幅が変わるため、画面幅のブレークポイントでは決められない）。
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type DragEvent, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { t, type MessageKey } from '@ses/i18n';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Field,
  Icon,
  Input,
  SECONDARY_LINK_CLASSES,
  SegmentedControl,
  Select,
  Skeleton,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  cn,
  type IconName,
} from '@ses/ui';
import { Tooltip } from '@ses/ui/client';
import { engineerIntakeFromText, jstToday } from '../../../../lib/ai-intake/engineer-intake';
import { extractTextFromFile, INTAKE_FILE_ACCEPT, INTAKE_TEXT_MAX_LENGTH, type FileTextOutcome } from '../../../../lib/ai-intake/file-text';
import { mergeIntake, type IntakeCandidate, type IntakeSourceResult } from '../../../../lib/ai-intake/merge';
import { ENGINEER_GENDER_MESSAGE_KEYS, ENGINEER_GENDER_OPTIONS } from '../../../../lib/engineers/labels';
import { SKILL_SHEET_CONTENT_TYPES } from '../../../../lib/skill-sheets/schemas';
import { uploadSkillSheet } from '../../../../lib/skill-sheets/upload-client';
import {
  toRequestBody,
  validateCareers,
  type CareerRowErrors,
  type EngineerFormCareer,
  type EngineerFormMessages,
  type EngineerFormSkill,
  type EngineerFormValues,
  type SelectOption,
  type SkillDictionaryOption,
} from '../_form/engineer-form';

type Mode = 'AI' | 'MANUAL';
type Stage = 'input' | 'confirm';
type FileErrorReason = Extract<FileTextOutcome, { ok: false }>['reason'];

type IntakeFile = {
  readonly id: number;
  readonly file: File;
  readonly status: 'reading' | 'ready' | 'error';
  readonly reason?: FileErrorReason;
  readonly text?: string;
};

export type EngineerRegistrationProps = {
  readonly initial: EngineerFormValues;
  readonly skillDictionary: readonly SkillDictionaryOption[];
  readonly availabilityOptions: readonly SelectOption[];
  readonly remoteModeOptions: readonly SelectOption[];
  readonly prefectureOptions: readonly SelectOption[];
  readonly cancelHref: string;
  readonly messages: EngineerFormMessages;
};

const FILE_ERROR_KEYS = {
  UNSUPPORTED: 'engineers.intake.file.error.UNSUPPORTED',
  LEGACY_OFFICE: 'engineers.intake.file.error.LEGACY_OFFICE',
  TOO_LARGE: 'engineers.intake.file.error.TOO_LARGE',
  EMPTY: 'engineers.intake.file.error.EMPTY',
  BROKEN: 'engineers.intake.file.error.BROKEN',
} as const satisfies Record<FileErrorReason, MessageKey>;

const SKILL_CATEGORY_KEYS: Readonly<Record<string, MessageKey>> = {
  LANGUAGE: 'engineers.intake.category.LANGUAGE',
  FRAMEWORK: 'engineers.intake.category.FRAMEWORK',
  DATABASE: 'engineers.intake.category.DATABASE',
  CLOUD: 'engineers.intake.category.CLOUD',
  INFRA: 'engineers.intake.category.INFRA',
  AI: 'engineers.intake.category.AI',
  PROCESS: 'engineers.intake.category.PROCESS',
  SECURITY: 'engineers.intake.category.SECURITY',
  TOOL: 'engineers.intake.category.TOOL',
};

function categoryLabel(category: string): string {
  const key = SKILL_CATEGORY_KEYS[category];
  return key === undefined ? category : t(key);
}

/** スキル名の比較用（全角・半角と大文字・小文字の違いを無視する）。 */
/** カテゴリの選択肢「その他（自由入力）」の値。辞書のカテゴリと重ならない。 */
const FREE_SKILL_CATEGORY = '__FREE__';

function skillKey(name: string): string {
  return name.normalize('NFKC').trim().toLowerCase();
}

function isSkillSheetType(contentType: string): boolean {
  return (SKILL_SHEET_CONTENT_TYPES as readonly string[]).includes(contentType);
}

function fileSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${String(Math.max(1, Math.round(bytes / 1024)))} KB`;
}

/** 単価（円の文字列）⇄ 万円の入力。 */
function yenToMan(yen: string): string {
  if (yen.trim() === '') return '';
  const value = Number(yen);
  return Number.isFinite(value) ? String(Math.round(value / 1000) / 10) : '';
}
function manToYen(man: string): string {
  if (man.trim() === '') return '';
  const value = Number(man);
  return Number.isFinite(value) ? String(Math.round(value * 10_000)) : '';
}

/** 技術名の AI 確認（既存の `POST /api/ai-intake`）。使えなければ `null`（辞書の一致をそのまま使う）。 */
async function confirmSkillsWithAi(skills: readonly string[]): Promise<readonly string[] | null> {
  try {
    const response = await fetch('/api/ai-intake', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'ENGINEER', skills: skills.slice(0, 50) }),
    });
    if (!response.ok) return null;
    const { runId } = (await response.json()) as { runId: string };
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

type CareerSummaryGeneration = 'IDLE' | 'RUNNING' | 'DONE' | 'FAILED' | 'QUOTA' | 'COST_LIMIT' | 'NO_INPUT';

/**
 * ✅ 2026-12-03（宮田の指示）: 入力中の経歴とスキルから経歴サマリを AI で作る（`POST /api/ai-intake/career-summary`）。
 * 🔴 送るのは経歴の行とスキル名・年数、伏せるための既知値（氏名・イニシャル・連絡先・単価）だけ。サーバが伏せてから AI に渡す。
 */
async function generateCareerSummaryWithAi(values: EngineerFormValues): Promise<{ readonly status: CareerSummaryGeneration; readonly summary?: string; readonly runId?: string }> {
  const month = /^\d{4}-(0[1-9]|1[0-2])$/;
  const careers = values.careers
    .filter((career) => !career.removed && month.test(career.periodFrom))
    .map((career) => ({
      periodFrom: career.periodFrom,
      periodTo: career.ongoing || !month.test(career.periodTo) ? null : career.periodTo,
      role: career.role.slice(0, 200),
      description: career.description.slice(0, 4000),
      technologies: career.technologies.slice(0, 1000),
    }));
  const skills = [
    ...values.skills.map((skill) => ({ name: skill.name, years: Number(skill.yearsOfExperience) || 0, free: false })),
    ...(values.freeSkills ?? []).map((skill) => ({ name: skill.label, years: Number(skill.yearsOfExperience) || 0, free: true })),
  ].map((skill) => ({ name: skill.name.slice(0, 80), years: Math.min(99, Math.max(0, skill.years)), free: skill.free }));
  const present = (list: readonly (string | undefined)[]): string[] => list.map((value) => (value ?? '').trim()).filter((value) => value !== '');
  try {
    const response = await fetch('/api/ai-intake/career-summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        careers: careers.slice(0, 50),
        skills: skills.slice(0, 100),
        known: {
          fullNames: present([values.displayName, values.initials]),
          birthDates: [],
          emails: present([values.contactEmail]),
          phones: present([values.contactPhone]),
          affiliations: [],
          unitPrices: present([values.unitPrice]),
        },
      }),
    });
    if (!response.ok) return { status: 'FAILED' };
    const started = (await response.json()) as { status: 'PENDING' | 'NO_INPUT'; runId?: string };
    if (started.status === 'NO_INPUT' || started.runId === undefined) return { status: 'NO_INPUT' };
    for (let attempt = 0; attempt < 40; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const poll = await fetch(`/api/ai-intake/career-summary?runId=${encodeURIComponent(started.runId)}`, { cache: 'no-store' });
      if (!poll.ok) return { status: 'FAILED' };
      const result = (await poll.json()) as { status: 'PENDING' | 'COMPLETED' | 'SKIPPED' | 'FAILED'; summary?: string; reason?: 'QUOTA' | 'COST_LIMIT' };
      if (result.status === 'COMPLETED' && result.summary !== undefined) return { status: 'DONE', summary: result.summary, runId: started.runId };
      if (result.status === 'SKIPPED') return { status: result.reason === 'QUOTA' ? 'QUOTA' : 'COST_LIMIT' };
      if (result.status === 'FAILED') return { status: 'FAILED' };
    }
    return { status: 'FAILED' };
  } catch {
    return { status: 'FAILED' };
  }
}

// ============================================================================
// 小さな部品（画面の中だけ。🔴 本体の外で定義する —— 中で定義すると描くたびに別部品になり、入力中に欄が作り直される）
// ============================================================================

function StageBar({ stage }: { readonly stage: Stage }) {
  const steps = [
    { key: 'input', label: t('engineers.intake.step.input') },
    { key: 'confirm', label: t('engineers.intake.step.confirm') },
    { key: 'done', label: t('engineers.intake.step.done') },
  ] as const;
  const current = stage === 'confirm' ? 1 : 0;
  return (
    <ol className="m-0 flex list-none items-center gap-1 p-0" aria-label={t('engineers.intake.steps.label')} data-testid="engineer-registration-steps">
      {steps.map((step, index) => (
        <li
          key={step.key}
          aria-current={index === current ? 'step' : undefined}
          data-state={index < current ? 'DONE' : index === current ? 'CURRENT' : 'TODO'}
          className={cn(
            'flex items-center gap-1.5 rounded-full px-3 py-1 text-cell',
            index === current ? 'bg-brand font-semibold text-brand-fg' : index < current ? 'text-brand' : 'text-fg-muted',
          )}
        >
          {index < current ? <Icon name="circle-check" size="sm" /> : (
            <span className={cn('inline-flex size-4 items-center justify-center rounded-full border text-xs leading-none', index === current ? 'border-brand-fg' : 'border-fg-muted')} aria-hidden="true">{index + 1}</span>
          )}
          {step.label}
        </li>
      ))}
    </ol>
  );
}

function SectionTitle({ icon, title, aside }: { readonly icon: IconName; readonly title: string; readonly aside?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h3 className="m-0 flex items-center gap-2 text-body font-semibold text-fg">
        <Icon name={icon} size="sm" className="text-fg-muted" />
        {title}
      </h3>
      {aside}
    </div>
  );
}

function Help({ text }: { readonly text: string }) {
  return (
    <Tooltip content={text}>
      <span className="inline-flex text-fg-muted" tabIndex={0} aria-label={text}>
        <Icon name="circle-help" size="sm" />
      </span>
    </Tooltip>
  );
}

function WithUnit({ unit, children }: { readonly unit: string; readonly children: ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      {children}
      <span className="shrink-0 text-cell text-fg-muted">{unit}</span>
    </span>
  );
}

type ReviewState = {
  readonly aiFilled: ReadonlySet<string>;
  readonly candidates: Readonly<Record<string, readonly IntakeCandidate[]>>;
  /** 候補の値を画面の表記にする（単価は万円、選択肢はラベル）。 */
  readonly display: (field: string, value: string) => string;
};

/** ラベル（AI の印・ヘルプ）と、候補（要確認）を持つ欄。 */
function Item({ review, field, label, help, className, children }: {
  readonly review: ReviewState;
  readonly field?: string;
  readonly label: string;
  readonly help?: string;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  const pending = field === undefined ? undefined : review.candidates[field];
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', pending !== undefined ? 'rounded-md bg-warning-bg ring-4 ring-warning-bg' : null, className)} data-review={pending !== undefined ? 'true' : undefined}>
      <Field
        as="div"
        className="gap-1.5"
        label={
          <span className="inline-flex items-center gap-1.5">
            {label}
            {field !== undefined && review.aiFilled.has(field) ? (
              <Tooltip content={t('engineers.intake.aiFilledTip')}>
                <span className="inline-flex text-brand" data-testid={`engineer-ai-filled-${field}`} tabIndex={0} aria-label={t('engineers.intake.aiFilledTip')}>
                  <Icon name="sparkles" size="sm" />
                </span>
              </Tooltip>
            ) : null}
            {pending !== undefined ? <Icon name="circle-help" size="sm" className="text-warning" /> : null}
            {help === undefined ? null : <Help text={help} />}
          </span>
        }
      >
        {children}
      </Field>
      {pending !== undefined && field !== undefined ? (
        <p className="m-0 truncate text-xs text-fg" data-testid={`engineer-candidate-${field}`}>
          {t('engineers.intake.candidateInline').replace('{values}', pending.map((candidate) => review.display(field, candidate.value)).join(' / '))}
        </p>
      ) : null}
    </div>
  );
}


// ---------------------------------------------------------------- 確認画面の部品
// ✅ 2026-12-03（宮田の指示「確認画面の UI 改善」）: 確認画面は登録後の人材詳細のプレビュー。
//    `docs/04` §S-007（2026-12-03 の追記）。

/** 稼働状況の印（`StatusBadge` の `engineer` の状態名）。 */
type EngineerBadgeState = ComponentProps<typeof StatusBadge<'engineer'>>['state'];


/** 確認画面のセクション。🔴 任意項目だけで全部空なら畳んで「未入力」（開けば全項目を確かめられる。項目は消さない）。 */
function ConfirmSection({ title, titleNote, icon, count, empty, testKey, className, children }: {
  readonly title: string;
  readonly icon: IconName;
  readonly count?: number;
  readonly empty?: boolean;
  /** タイトルの右の注記（「※非公開」など）。 */
  readonly titleNote?: string;
  /** testid は `engineer-confirm-{testKey}`。 */
  readonly testKey: string;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  const header = (
    <div className="flex items-center justify-between gap-2">
      <h3 className="m-0 flex min-w-0 items-center gap-2 text-body font-semibold text-fg">
        <Icon name={icon} size="sm" className="text-fg-muted" />
        {title}
        {titleNote === undefined ? null : <span className="text-cell font-normal text-warning">{titleNote}</span>}
        {count === undefined || empty ? null : <span className="text-cell text-fg-muted tabular-nums">{count}</span>}
        {empty ? <span className="text-cell font-normal text-fg-placeholder">{t('engineers.intake.confirm.empty')}</span> : null}
        {empty ? <Icon name="chevron-down" size="sm" className="text-fg-muted group-open:rotate-180" /> : null}
      </h3>
    </div>
  );
  if (empty) {
    return (
      <Card className={cn('p-4', className)} data-testid={`engineer-confirm-${testKey}`} data-empty="true">
        <details className="group">
          <summary className="cursor-pointer list-none">{header}</summary>
          <div className="mt-3">{children}</div>
        </details>
      </Card>
    );
  }
  return <Card className={cn('flex flex-col gap-3 p-4', className)} data-testid={`engineer-confirm-${testKey}`}>{header}{children}</Card>;
}

/** ラベル（上・小さい灰色）と値（下）。未入力は薄い「—」。 */
function Value({ label, value, className }: { readonly label: ReactNode; readonly value: string; readonly className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className={cn('m-0 min-w-0 whitespace-pre-wrap break-words text-body', value === '' ? 'text-fg-placeholder' : 'font-medium text-fg')}>{value === '' ? '—' : value}</dd>
    </div>
  );
}

/** サマリの主要な営業情報（数値は大きく、単位は小さく）。 */
function Metric({ label, value, unit, testKey }: { readonly label: string; readonly value: string; readonly unit?: string; readonly testKey: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1" data-testid={`engineer-confirm-metric-${testKey}`}>
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="m-0 flex min-w-0 items-baseline gap-1">
        {value === '' ? <span className="text-lg font-normal text-fg-placeholder">—</span> : (
          <>
            <span className="truncate text-lg text-fg tabular-nums">{value}</span>
            {unit === undefined ? null : <span className="text-xs text-fg-muted">{unit}</span>}
          </>
        )}
      </dd>
    </div>
  );
}

/** アバターの文字（イニシャルの英字 2 文字。無ければ氏名の先頭 1 文字）。 */
function avatarText(initials: string, displayName: string): string {
  const letters = initials.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 2);
  return letters !== '' ? letters : Array.from(displayName.trim()).slice(0, 1).join('');
}

/** `YYYY-MM-DD` → `YYYY/MM/DD`。 */
function slashDate(value: string): string {
  return value.replaceAll('-', '/');
}

// ============================================================================
// 本体
// ============================================================================

export function EngineerRegistration({
  initial,
  skillDictionary,
  availabilityOptions,
  remoteModeOptions,
  prefectureOptions,
  cancelHref,
  messages,
}: EngineerRegistrationProps) {
  const [mode, setMode] = useState<Mode>('AI');
  const [stage, setStage] = useState<Stage>('input');
  const [values, setValues] = useState<EngineerFormValues>(initial);
  const [dirty, setDirty] = useState(false);
  const [aiFilled, setAiFilled] = useState<ReadonlySet<string>>(() => new Set());
  const [candidates, setCandidates] = useState<Readonly<Record<string, readonly IntakeCandidate[]>>>({});
  const [summary, setSummary] = useState<{ readonly ageText: string | null; readonly skillCheckUnavailable: boolean } | null>(null);
  const [text, setText] = useState('');
  const [files, setFiles] = useState<readonly IntakeFile[]>([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [missingName, setMissingName] = useState(false);
  const [careerErrors, setCareerErrors] = useState<Readonly<Record<string, CareerRowErrors>>>({});
  const [createdWithoutSheet, setCreatedWithoutSheet] = useState<string | null>(null);
  const [skillCategory, setSkillCategory] = useState('');
  const [skillDraftId, setSkillDraftId] = useState('');
  const [skillDraftName, setSkillDraftName] = useState('');
  const [skillDraftYears, setSkillDraftYears] = useState('');
  const [skillDuplicate, setSkillDuplicate] = useState(false);
  const [summaryGeneration, setSummaryGeneration] = useState<CareerSummaryGeneration>('IDLE');
  /** 最後に「AIで生成」した実行記録（登録時に渡し、出所を残す）。 */
  const [summaryRunId, setSummaryRunId] = useState<string | null>(null);
  const fileSeq = useRef(0);
  const careerSeq = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 未保存の離脱確認（既存の登録フォームと同じ）。
  useEffect(() => {
    if (!dirty) return undefined;
    const handler = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
      event.returnValue = messages.leaveConfirm;
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty, messages.leaveConfirm]);

  const update = useCallback((patch: Partial<EngineerFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setDirty(true);
    const touched = Object.keys(patch).map((key) => (key === 'newSkillLabels' || key === 'freeSkills' ? 'skills' : key));
    setAiFilled((current) => (touched.some((key) => current.has(key)) ? new Set([...current].filter((key) => !touched.includes(key))) : current));
  }, []);

  const display = useCallback((field: string, value: string): string => {
    const label = (options: readonly SelectOption[]): string => options.find((option) => option.value === value)?.label ?? value;
    switch (field) {
      case 'unitPrice': return value === '' ? '' : `${yenToMan(value)}${t('engineers.intake.manYen')}`;
      case 'availability': return label(availabilityOptions);
      case 'remoteMode': return label(remoteModeOptions);
      case 'residencePrefecture': return label(prefectureOptions);
      case 'employmentType': return t(value === 'FREELANCE' ? 'engineers.employmentType.FREELANCE' : 'engineers.employmentType.PROPER');
      case 'gender': return value in ENGINEER_GENDER_MESSAGE_KEYS ? t(ENGINEER_GENDER_MESSAGE_KEYS[value as keyof typeof ENGINEER_GENDER_MESSAGE_KEYS]) : value;
      case 'utilizationRate': return `${value}%`;
      default: return value;
    }
  }, [availabilityOptions, remoteModeOptions, prefectureOptions]);
  const review: ReviewState = useMemo(() => ({ aiFilled, candidates, display }), [aiFilled, candidates, display]);
  function adoptCandidate(field: string, candidate: IntakeCandidate): void {
    setValues((current) => ({ ...current, [field]: candidate.value }));
    setAiFilled((current) => new Set([...current, field]));
    dismissCandidate(field);
  }
  function dismissCandidate(field: string): void {
    setCandidates((current) => { const next = { ...current }; delete next[field]; return next; });
  }

  // ---------------------------------------------------------------- 取り込み
  async function addFiles(list: FileList | null): Promise<void> {
    if (list === null) return;
    const picked = Array.from(list);
    if (fileInputRef.current !== null) fileInputRef.current.value = '';
    for (const file of picked) {
      fileSeq.current += 1;
      const id = fileSeq.current;
      setFiles((current) => [...current, { id, file, status: 'reading' }]);
      const outcome = await extractTextFromFile(file);
      setFiles((current) => current.map((entry) => {
        if (entry.id !== id) return entry;
        return outcome.ok ? { ...entry, status: 'ready', text: outcome.text } : { ...entry, status: 'error', reason: outcome.reason };
      }));
    }
    setDirty(true);
  }

  function onDrop(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setDragging(false);
    void addFiles(event.dataTransfer.files);
  }

  const readyFiles = files.filter((entry) => entry.status === 'ready' && entry.text !== undefined);
  const canAnalyze = !busy && (text.trim() !== '' || readyFiles.length > 0);

  async function analyze(): Promise<void> {
    if (!canAnalyze) return;
    setBusy(true);
    setAnalyzeError(null);
    try {
      const today = jstToday();
      const names = skillDictionary.map((entry) => entry.name);
      const parsed = [
        ...(text.trim() === '' ? [] : [{ source: t('engineers.intake.sourceText'), intake: engineerIntakeFromText(text, today, names) }]),
        ...readyFiles.map((entry) => ({ source: entry.file.name, intake: engineerIntakeFromText(entry.text ?? '', today, names) })),
      ];
      if (parsed.every(({ intake }) => Object.keys(intake.values).length === 0 && intake.skillNames.length === 0)) {
        setAnalyzeError(t('engineers.intake.nothingRead'));
        return;
      }
      const allSkills = [...new Set(parsed.flatMap(({ intake }) => intake.skillNames))];
      let kept: ReadonlySet<string> | null = null;
      if (allSkills.length > 0) {
        const confirmed = await confirmSkillsWithAi(allSkills);
        if (confirmed !== null) kept = new Set(confirmed.map((name) => name.normalize('NFKC').trim()));
      }
      const byName = new Map(skillDictionary.map((entry) => [entry.name.normalize('NFKC').trim(), entry]));
      const sources: IntakeSourceResult[] = parsed.map(({ source, intake }) => ({
        source,
        values: intake.values as Record<string, string>,
        skills: intake.skillNames
          .filter((name) => kept === null || kept.has(name.normalize('NFKC').trim()))
          .flatMap((name) => {
            const entry = byName.get(name.normalize('NFKC').trim());
            if (entry === undefined) return [];
            const years = intake.skillYears[name.normalize('NFKC').trim().toLowerCase()];
            return [{ skillId: entry.id, name: entry.name, years: years ?? null }];
          }),
      }));
      const merged = mergeIntake(
        { values: values as unknown as Record<string, string>, skills: values.skills, candidates },
        sources,
      );
      setValues((current) => ({ ...current, ...(merged.values as unknown as Partial<EngineerFormValues>), skills: merged.skills }));
      setCandidates(merged.candidates);
      setAiFilled((current) => new Set([...current, ...merged.filled]));
      setSummary({
        ageText: parsed.find(({ intake }) => intake.ageText !== null)?.intake.ageText ?? null,
        skillCheckUnavailable: allSkills.length > 0 && kept === null,
      });
      setDirty(true);
    } finally {
      setBusy(false);
    }
  }

  // ---------------------------------------------------------------- スキル・経歴
  const categoryOf = useMemo(() => new Map(skillDictionary.map((entry) => [entry.id, entry.category])), [skillDictionary]);
  const dictionaryByKey = useMemo(() => new Map(skillDictionary.map((entry) => [skillKey(entry.name), entry])), [skillDictionary]);
  const categories = useMemo(() => [...new Set(skillDictionary.map((entry) => entry.category))], [skillDictionary]);
  const skillChoices = skillDictionary.filter((entry) => (skillCategory === '' || entry.category === skillCategory) && !values.skills.some((skill) => skill.skillId === entry.id));
  const freeSkills = values.freeSkills ?? [];
  const skillCount = values.skills.length + freeSkills.length;

  /**
   * ✅ 2026-12-03（宮田の指示）: カテゴリ → スキルの順に辞書から選ぶ。辞書に無い名前は、カテゴリで
   * 「その他」を選ぶと自由に入力でき、「辞書外」として名前と経験年数ごと保存する（`engineers.free_skills`）。
   * 自由入力の名前が辞書の名前と一致したときは辞書のスキルとして足す。
   */
  function addSkill(): void {
    const years = skillDraftYears.trim() === '' ? '0' : skillDraftYears.trim();
    const entry = skillCategory === FREE_SKILL_CATEGORY
      ? dictionaryByKey.get(skillKey(skillDraftName.trim()))
      : skillDictionary.find((item) => item.id === skillDraftId);
    const name = skillDraftName.trim();
    if (entry === undefined && (skillCategory !== FREE_SKILL_CATEGORY || name === '')) return;
    const duplicate = entry !== undefined
      ? values.skills.some((skill) => skill.skillId === entry.id)
      : freeSkills.some((skill) => skillKey(skill.label) === skillKey(name));
    if (duplicate) { setSkillDuplicate(true); return; }
    if (entry !== undefined) {
      update({ skills: [...values.skills, { skillId: entry.id, name: entry.name, yearsOfExperience: years, level: '' }] });
    } else {
      update({ freeSkills: [...freeSkills, { label: name, yearsOfExperience: years }] });
    }
    setSkillDraftId('');
    setSkillDraftName('');
    setSkillDraftYears('');
    setSkillDuplicate(false);
  }
  function updateSkill(skillId: string, patch: Partial<EngineerFormSkill>): void {
    update({ skills: values.skills.map((skill) => (skill.skillId === skillId ? { ...skill, ...patch } : skill)) });
  }
  async function generateSummary(): Promise<void> {
    setSummaryGeneration('RUNNING');
    const result = await generateCareerSummaryWithAi(values);
    if (result.summary !== undefined) update({ careerSummary: result.summary });
    if (result.runId !== undefined) setSummaryRunId(result.runId);
    setSummaryGeneration(result.status);
  }
  function addCareer(): void {
    careerSeq.current += 1;
    update({ careers: [...values.careers, { key: `new-${String(careerSeq.current)}`, id: null, periodFrom: '', periodTo: '', ongoing: false, role: '', description: '', technologies: '', removed: false }] });
  }
  function updateCareer(key: string, patch: Partial<EngineerFormCareer>): void {
    update({ careers: values.careers.map((career) => (career.key === key ? { ...career, ...patch } : career)) });
  }

  // ---------------------------------------------------------------- 確認・登録
  const careers = values.careers.filter((career) => !career.removed);
  const nameFilled = values.displayName.trim() !== '';
  const reviewCount = Object.keys(candidates).length;

  function toConfirm(): void {
    const errors = validateCareers(values.careers, messages);
    setCareerErrors(errors);
    if (!nameFilled) {
      setMissingName(true);
      document.querySelector<HTMLElement>('[data-testid="engineer-display-name"]')?.focus();
      return;
    }
    if (Object.keys(errors).length > 0) return;
    setMissingName(false);
    setStage('confirm');
    window.scrollTo({ top: 0 });
  }

  async function register(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (stage !== 'confirm') { toConfirm(); return; }
    if (submitting) return;
    setSubmitting(true);
    setSaveError(false);
    try {
      const response = await fetch('/api/engineers', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        // ✅ 2026-12-03（宮田の指示「勤務地・希望勤務地はいらない」）: 画面に勤務地を出さず、在住地を勤務地として送る
        //    （候補検索の「通勤できる」条件と匿名候補の勤務地は `prefecture` を使うため、空にしない）。
        body: JSON.stringify({
          ...toRequestBody({ ...values, prefecture: values.residencePrefecture ?? '' }, true),
          ...(summaryRunId === null ? {} : { careerSummaryAiRunId: summaryRunId }),
        }),
      });
      if (!response.ok) { setSaveError(true); return; }
      const created = (await response.json()) as { readonly id: string };
      setDirty(false);
      // 読み取りに使ったファイル（保存できる形式のもの）を 1 版ずつ保存する。失敗しても登録は取り消さない。
      for (const entry of files.filter((item) => isSkillSheetType(item.file.type))) {
        const uploaded = await uploadSkillSheet(
          { engineerId: created.id, fileName: entry.file.name, contentType: entry.file.type, byteSize: entry.file.size, note: null, body: entry.file },
          { fetch: globalThis.fetch.bind(globalThis) },
        ).catch(() => ({ ok: false as const, code: null }));
        if (!uploaded.ok) { setCreatedWithoutSheet(created.id); return; }
      }
      window.location.assign(`/engineers/${created.id}`);
    } catch {
      setSaveError(true);
    } finally {
      setSubmitting(false);
    }
  }

  const fieldLabels: Readonly<Record<string, string>> = {
    displayName: messages.displayNameLabel,
    initials: t('engineers.initials.label'),
    gender: t('engineers.gender.label'),
    residencePrefecture: t('engineers.residence.label'),
    nearestStation: t('engineers.nearestStation.label'),
    availability: messages.availabilityLabel,
    availableFrom: messages.availableFromLabel,
    utilizationRate: t('engineers.intake.utilization'),
    unitPrice: t('engineers.intake.unitPriceMonthly'),
    employmentType: t('engineers.employmentType.label'),
    remoteMode: t('engineers.workStyle.label'),
    officeDaysPerWeek: t('engineers.officeDays.label'),
    preferenceNote: messages.preferenceNoteLabel,
    careerSummary: t('engineers.careerSummary.label'),
    publicMemo: t('engineers.publicMemo.label'),
    internalMemo: t('engineers.internalMemo.label'),
    contactEmail: messages.contactEmailLabel,
    contactPhone: messages.contactPhoneLabel,
  };
  const currentOf = (field: string): string => String((values as unknown as Record<string, unknown>)[field] ?? '');
  /** 要確認（食い違い）の一覧。右カラムの上に出し、欄ごとに「採用 / 今の値のまま」を選ぶ。 */
  const reviewPanel = reviewCount === 0 ? null : (
    <div className="flex flex-col gap-2 rounded-md border border-warning-border bg-warning-bg px-3 py-2" data-testid="engineer-review-panel">
      <p className="m-0 flex items-center gap-1.5 text-cell font-semibold text-fg">
        <Icon name="circle-help" size="sm" className="text-warning" />
        {t('engineers.intake.reviewLead')}
      </p>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {Object.entries(candidates).map(([field, list]) => (
          <li key={field} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-cell" data-testid={`engineer-review-${field}`}>
            <span className="w-28 shrink-0 font-semibold text-fg">{fieldLabels[field] ?? field}</span>
            <span className="text-fg-muted">{t('engineers.intake.reviewCurrent').replace('{value}', display(field, currentOf(field)) || messages.reviewNotEntered)}</span>
            {list.map((candidate) => (
              <Button key={`${candidate.source}-${candidate.value}`} type="button" size="sm" variant="secondary" onClick={() => adoptCandidate(field, candidate)} data-testid={`engineer-review-adopt-${field}`}>
                {t('engineers.intake.adopt').replace('{value}', display(field, candidate.value)).replace('{source}', candidate.source)}
              </Button>
            ))}
            <Button type="button" size="sm" variant="ghost" onClick={() => dismissCandidate(field)} data-testid={`engineer-review-keep-${field}`}>{t('engineers.intake.keep')}</Button>
          </li>
        ))}
      </ul>
    </div>
  );

  // ---------------------------------------------------------------- 左カラム（取り込み）
  const fileArea = (
    <div className="flex flex-col gap-2">
      <div
        data-testid="engineer-intake-dropzone"
        data-dragging={dragging ? 'true' : undefined}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn('flex items-center gap-3 rounded-md border border-dashed px-3 py-3', dragging ? 'border-brand bg-brand-bg' : 'border-border-strong bg-bg-subtle')}
      >
        <Icon name="upload" className="shrink-0 text-fg-muted" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-cell font-semibold text-fg">{t('engineers.intake.fileTitle')}</span>
          <span className="text-xs text-fg-muted">{t('engineers.intake.fileFormats')}</span>
        </span>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={INTAKE_FILE_ACCEPT}
          className="sr-only"
          aria-label={t('engineers.intake.file.label')}
          onChange={(event) => void addFiles(event.target.files)}
          data-testid="engineer-intake-file"
        />
        <Button type="button" variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>{t('engineers.intake.fileSelect')}</Button>
      </div>
      {files.length === 0 ? null : (
        <ul className="m-0 flex list-none flex-col divide-y divide-border rounded-md border border-border p-0" data-testid="engineer-intake-files">
          {files.map((entry) => (
            <li key={entry.id} className="flex items-center gap-2 px-3 py-2">
              <Icon name="file-text" size="sm" className="shrink-0 text-fg-muted" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-cell text-fg" title={entry.file.name}>{entry.file.name}</span>
                <span className="text-xs text-fg-muted">
                  {fileSize(entry.file.size)}
                  {' ・ '}
                  {entry.status === 'reading' ? t('engineers.intake.file.reading')
                    : entry.status === 'error' ? <span className="text-danger">{t(FILE_ERROR_KEYS[entry.reason ?? 'BROKEN'])}</span>
                    : t('engineers.intake.file.ready')}
                  {entry.status !== 'reading' ? (
                    <>{' ・ '}{isSkillSheetType(entry.file.type) ? t('engineers.intake.file.willSave') : t('engineers.intake.file.notSaved')}</>
                  ) : null}
                </span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={t('engineers.intake.file.remove').replace('{name}', entry.file.name)}
                onClick={() => setFiles((current) => current.filter((item) => item.id !== entry.id))}
                data-testid={`engineer-intake-file-remove-${String(entry.id)}`}
              >
                <Icon name="x" size="sm" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  const sourceColumn = (
    <aside
      className="flex w-full flex-col gap-4 rounded-md border border-border bg-bg p-4 xl:sticky xl:top-28 xl:max-h-[calc(100dvh-13rem)] xl:w-96 2xl:w-md xl:shrink-0 xl:self-start xl:overflow-y-auto"
      data-testid="intake-start"
      aria-labelledby="engineer-intake-title"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="engineer-intake-title" className="m-0 text-body font-semibold text-fg">{t('engineers.intake.sourceStep')}</h2>
        <Button type="button" variant="ghost" size="sm" onClick={() => setText('')} disabled={text === ''} data-testid="engineer-intake-clear">
          {t('engineers.intake.clearText')}
        </Button>
      </div>
      <div className="flex flex-col gap-1">
        <Textarea
          aria-label={t('engineers.intake.text.label')}
          placeholder={t('engineers.intake.textPlaceholder')}
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={13}
          maxLength={INTAKE_TEXT_MAX_LENGTH}
          data-testid="intake-text"
        />
        <p className="m-0 text-right text-xs text-fg-muted tabular-nums">
          {t('engineers.intake.charCount').replace('{count}', text.length.toLocaleString('ja-JP')).replace('{max}', INTAKE_TEXT_MAX_LENGTH.toLocaleString('ja-JP'))}
        </p>
      </div>
      {fileArea}
      <Button type="button" onClick={() => void analyze()} disabled={!canAnalyze} data-testid="intake-analyze">
        <Icon name="sparkles" size="sm" />
        {busy ? t('engineers.intake.analyzing') : t('engineers.intake.analyzeToForm')}
      </Button>
      {busy ? <div role="status"><Skeleton lines={2} className="motion-reduce:animate-none" /></div> : null}
      {analyzeError !== null ? <p role="alert" className="m-0 text-body text-danger">{analyzeError}</p> : null}
      <details className="text-xs text-fg-muted">
        <summary className="cursor-pointer">{t('engineers.intake.privacySummary')}</summary>
        <p className="m-0 mt-1">{t('engineers.intake.privacy')}</p>
      </details>
    </aside>
  );

  // ---------------------------------------------------------------- 右カラム（フォーム）
  const locked = submitting;
  const form = (
    <div className="flex flex-col gap-6">
      {/* 基本情報 */}
      <section data-testid="engineer-section-basic">
        <SectionTitle icon="users" title={t('engineers.intake.section.basic')} aside={<Badge variant="neutral" data-testid="engineer-ownership">{messages.ownershipValue}</Badge>} />
        <div className="grid grid-cols-2 gap-x-4 gap-y-4 @2xl:grid-cols-6">
          <Item review={review} field="displayName" label={`${messages.displayNameLabel} *`} help={t('engineers.intake.help.displayName')} className="col-span-2">
            <Input
              value={values.displayName}
              onChange={(event) => update({ displayName: event.target.value })}
              placeholder={t('engineers.intake.placeholder.displayName')}
              aria-invalid={missingName && !nameFilled ? true : undefined}
              disabled={locked}
              data-testid="engineer-display-name"
            />
            {missingName && !nameFilled ? <p role="alert" className="m-0 text-xs text-danger">{t('engineers.intake.nameRequired')}</p> : null}
          </Item>
          <Item review={review} field="initials" label={t('engineers.initials.label')} help={t('engineers.initials.hint')}>
            <Input value={values.initials ?? ''} maxLength={10} placeholder="Y.Y" onChange={(event) => update({ initials: event.target.value })} disabled={locked} data-testid="engineer-initials" />
          </Item>
          <Item review={review} field="gender" label={t('engineers.gender.label')}>
            <Select value={values.gender ?? ''} onChange={(event) => update({ gender: event.target.value })} disabled={locked} data-testid="engineer-gender">
              <option value="">{t('engineers.gender.unset')}</option>
              {ENGINEER_GENDER_OPTIONS.map((gender) => <option key={gender} value={gender}>{t(ENGINEER_GENDER_MESSAGE_KEYS[gender])}</option>)}
            </Select>
          </Item>
          <Item review={review} field="residencePrefecture" label={t('engineers.residence.label')}>
            <Select value={values.residencePrefecture ?? ''} onChange={(event) => update({ residencePrefecture: event.target.value })} disabled={locked} data-testid="engineer-residence-prefecture">
              <option value="">{messages.valueUnset}</option>
              {prefectureOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </Select>
          </Item>
          <Item review={review} field="nearestStation" label={t('engineers.nearestStation.label')}>
            <Input value={values.nearestStation ?? ''} maxLength={50} placeholder={t('engineers.nearestStation.placeholder')} onChange={(event) => update({ nearestStation: event.target.value })} disabled={locked} data-testid="engineer-nearest-station" />
          </Item>
        </div>
        {summary?.ageText ? <p className="m-0 mt-2 text-xs text-fg-muted" data-testid="engineer-intake-age">{t('engineers.intake.review.age').replace('{age}', summary.ageText)}</p> : null}
      </section>

      {/* 稼働情報・営業条件 */}
      <section className="border-t border-border pt-5" data-testid="engineer-section-conditions">
        <SectionTitle icon="briefcase" title={t('engineers.intake.section.conditions')} />
        <div className="grid grid-cols-2 gap-x-4 gap-y-4 @2xl:grid-cols-4">
          <Item review={review} field="availability" label={messages.availabilityLabel}>
            <Select value={values.availability} onChange={(event) => update({ availability: event.target.value })} disabled={locked} data-testid="engineer-availability">
              {availabilityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </Select>
          </Item>
          <Item review={review} field="availableFrom" label={messages.availableFromLabel}>
            <Input type="date" value={values.availableFrom} onChange={(event) => update({ availableFrom: event.target.value })} disabled={locked} data-testid="engineer-available-from" />
          </Item>
          <Item review={review} field="utilizationRate" label={t('engineers.intake.utilization')}>
            <WithUnit unit="%">
              <Input type="number" inputMode="numeric" min={0} max={100} step={10} value={values.utilizationRate ?? ''} onChange={(event) => update({ utilizationRate: event.target.value })} disabled={locked} data-testid="engineer-utilization-rate" />
            </WithUnit>
          </Item>
          <Item review={review} field="unitPrice" label={t('engineers.intake.unitPriceMonthly')}>
            <WithUnit unit={t('engineers.intake.manYen')}>
              <Input type="number" inputMode="decimal" min={0} step={1} placeholder="65" value={yenToMan(values.unitPrice)} onChange={(event) => update({ unitPrice: manToYen(event.target.value) })} disabled={locked} data-testid="engineer-unit-price" />
            </WithUnit>
          </Item>
          <Item review={review} field="employmentType" label={t('engineers.employmentType.label')}>
            <Select value={values.employmentType || 'PROPER'} onChange={(event) => update({ employmentType: event.target.value })} disabled={locked} data-testid="engineer-employment-type">
              <option value="PROPER">{t('engineers.employmentType.PROPER')}</option>
              <option value="FREELANCE">{t('engineers.employmentType.FREELANCE')}</option>
            </Select>
          </Item>
          <Item review={review} field="remoteMode" label={t('engineers.workStyle.label')}>
            <Select value={values.remoteMode} onChange={(event) => update({ remoteMode: event.target.value, ...(event.target.value === 'PARTIAL_REMOTE' ? {} : { officeDaysPerWeek: '' }) })} disabled={locked} data-testid="engineer-remote-mode">
              <option value="">{messages.valueUnset}</option>
              {remoteModeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </Select>
          </Item>
          {values.remoteMode === 'PARTIAL_REMOTE' ? (
            <Item review={review} field="officeDaysPerWeek" label={t('engineers.officeDays.label')}>
              <WithUnit unit={t('engineers.intake.perWeek')}>
                <Input type="number" inputMode="numeric" min={1} max={5} step={1} value={values.officeDaysPerWeek ?? ''} onChange={(event) => update({ officeDaysPerWeek: event.target.value })} disabled={locked} data-testid="engineer-office-days" />
              </WithUnit>
            </Item>
          ) : null}
          <Item review={review} field="preferenceNote" label={messages.preferenceNoteLabel} className="col-span-2 @2xl:col-span-4">
            <Textarea rows={2} value={values.preferenceNote} placeholder={t('engineers.intake.placeholder.preference')} onChange={(event) => update({ preferenceNote: event.target.value })} disabled={locked} data-testid="engineer-preference-note" />
          </Item>
        </div>
      </section>

      {/* スキル */}
      <section className="border-t border-border pt-5" data-testid="engineer-section-skills">
        <SectionTitle
          icon="list-checks"
          title={`${messages.sectionSkills}（${String(skillCount)}${messages.reviewUnit}）`}
          aside={aiFilled.has('skills') ? <span className="inline-flex items-center gap-1 text-xs text-brand"><Icon name="sparkles" size="sm" />{t('engineers.intake.aiFilledTip')}</span> : null}
        />
        {/* 入力（上）→ 一覧（下）。カテゴリ → スキルの順に選ぶ（「その他」は自由入力）。 */}
        <div className="flex flex-wrap items-end gap-2">
          <Field as="div" width="auto" label={t('engineers.intake.skillCategory')}>
            <Select value={skillCategory} onChange={(event) => { setSkillCategory(event.target.value); setSkillDraftId(''); setSkillDraftName(''); setSkillDuplicate(false); }} disabled={locked} data-testid="engineer-skill-category">
              <option value="">{t('engineers.intake.allCategories')}</option>
              {categories.map((category) => <option key={category} value={category}>{categoryLabel(category)}</option>)}
              <option value={FREE_SKILL_CATEGORY}>{t('engineers.intake.skillFreeOption')}</option>
            </Select>
          </Field>
          {skillCategory === FREE_SKILL_CATEGORY ? (
            <Field as="div" width="auto" className="min-w-64 flex-1" label={messages.skillColumnSkill}>
              <Input
                value={skillDraftName}
                maxLength={80}
                placeholder={t('engineers.intake.skillInputPlaceholder')}
                onChange={(event) => { setSkillDraftName(event.target.value); setSkillDuplicate(false); }}
                onKeyDown={(event) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); addSkill(); } }}
                disabled={locked}
                data-testid="engineer-skill-name"
              />
            </Field>
          ) : (
            <Field as="div" width="auto" className="min-w-64 flex-1" label={messages.skillColumnSkill}>
              <Select value={skillDraftId} onChange={(event) => { setSkillDraftId(event.target.value); setSkillDuplicate(false); }} disabled={locked} data-testid="engineer-skill-select">
                <option value="">{messages.valueUnset}</option>
                {skillChoices.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
              </Select>
            </Field>
          )}
          <Field as="div" width="auto" label={messages.skillColumnYears}>
            <WithUnit unit={t('engineers.intake.yearsUnit')}>
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                className="w-20"
                value={skillDraftYears}
                onChange={(event) => setSkillDraftYears(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addSkill(); } }}
                disabled={locked}
                data-testid="engineer-skill-years"
              />
            </WithUnit>
          </Field>
          <Button type="button" variant="secondary" onClick={addSkill} disabled={locked || (skillCategory === FREE_SKILL_CATEGORY ? skillDraftName.trim() === '' : skillDraftId === '')} data-testid="engineer-skill-add">
            <Icon name="plus" size="sm" />
            {messages.skillAdd}
          </Button>
        </div>
        {skillDuplicate ? <p role="alert" className="m-0 mt-1 text-xs text-danger">{t('engineers.intake.skillDuplicate')}</p> : null}
        <div className="mt-4">
          <Table data-testid="engineer-skill-table">
            <TableHeader>
              <TableRow>
                <TableHead>{t('engineers.intake.skillCategory')}</TableHead>
                <TableHead>{messages.skillColumnSkill}</TableHead>
                <TableHead>{messages.skillColumnYears}</TableHead>
                <TableHead><span className="sr-only">{messages.skillColumnActions}</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {values.skills.map((skill) => (
                <TableRow key={skill.skillId} data-testid={`engineer-skill-row-${skill.skillId}`}>
                  <TableCell className="text-fg-muted">{categoryLabel(categoryOf.get(skill.skillId) ?? '')}</TableCell>
                  <TableCell>{skill.name}</TableCell>
                  <TableCell>
                    <WithUnit unit={t('engineers.intake.yearsUnit')}>
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        className="w-20"
                        aria-label={`${skill.name} ${messages.skillColumnYears}`}
                        value={skill.yearsOfExperience}
                        onChange={(event) => updateSkill(skill.skillId, { yearsOfExperience: event.target.value })}
                        disabled={locked}
                        data-testid={`engineer-skill-years-${skill.skillId}`}
                      />
                    </WithUnit>
                  </TableCell>
                  <TableCell>
                    <Button type="button" variant="ghost" size="sm" aria-label={`${skill.name} ${messages.skillRemove}`} onClick={() => update({ skills: values.skills.filter((item) => item.skillId !== skill.skillId) })} disabled={locked} data-testid={`engineer-skill-remove-${skill.skillId}`}>
                      <Icon name="trash" size="sm" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {freeSkills.map((skill, index) => (
                <TableRow key={`free-${skill.label}`} data-testid={`engineer-skill-free-row-${String(index)}`}>
                  <TableCell>
                    <span className="inline-flex items-center gap-1">
                      <Badge variant="neutral" shape="outline">{t('engineers.intake.skillFreeCategory')}</Badge>
                      <Help text={t('engineers.intake.skillFreeTip')} />
                    </span>
                  </TableCell>
                  <TableCell>{skill.label}</TableCell>
                  <TableCell>
                    <WithUnit unit={t('engineers.intake.yearsUnit')}>
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        className="w-20"
                        aria-label={`${skill.label} ${messages.skillColumnYears}`}
                        value={skill.yearsOfExperience}
                        onChange={(event) => update({ freeSkills: freeSkills.map((item, i) => (i === index ? { ...item, yearsOfExperience: event.target.value } : item)) })}
                        disabled={locked}
                        data-testid={`engineer-skill-free-years-${String(index)}`}
                      />
                    </WithUnit>
                  </TableCell>
                  <TableCell>
                    <Button type="button" variant="ghost" size="sm" aria-label={`${skill.label} ${messages.skillRemove}`} onClick={() => update({ freeSkills: freeSkills.filter((_, i) => i !== index) })} disabled={locked}>
                      <Icon name="trash" size="sm" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      {/* 経歴 */}
      <details className="group border-t border-border pt-5" open data-testid="engineer-section-careers">
        <summary className="cursor-pointer list-none">
          <SectionTitle
            icon="scroll-text"
            title={`${messages.sectionCareers}（${String(careers.length)}${messages.reviewUnit}）`}
            aside={<Icon name="chevron-down" size="sm" className="text-fg-muted group-open:rotate-180" />}
          />
        </summary>
        <div className="flex flex-col gap-3">
          {careers.length === 0 ? <p className="m-0 text-cell text-fg-muted" data-testid="engineer-career-empty">{messages.careerEmpty}</p> : null}
          {careers.map((career) => {
            const rowErrors = careerErrors[career.key] ?? {};
            return (
              <div key={career.key} className="flex flex-col gap-3 rounded-md border border-border p-3" data-testid={`engineer-career-row-${career.key}`}>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 @2xl:grid-cols-6">
                  <Field as="div" className="gap-1.5" label={messages.careerPeriodFromLabel} error={rowErrors.periodFrom}>
                    <Input type="month" value={career.periodFrom} onChange={(event) => updateCareer(career.key, { periodFrom: event.target.value })} disabled={locked} data-testid={`engineer-career-period-from-${career.key}`} />
                  </Field>
                  <Field as="div" className="gap-1.5" label={messages.careerPeriodToLabel} error={rowErrors.periodTo}>
                    <Input type="month" value={career.periodTo} onChange={(event) => updateCareer(career.key, { periodTo: event.target.value })} disabled={locked || career.ongoing} data-testid={`engineer-career-period-to-${career.key}`} />
                    <label className="flex items-center gap-1.5 text-xs text-fg-muted">
                      <Checkbox checked={career.ongoing} onChange={(event) => updateCareer(career.key, { ongoing: event.target.checked, periodTo: event.target.checked ? '' : career.periodTo })} disabled={locked} data-testid={`engineer-career-ongoing-${career.key}`} />
                      {messages.careerOngoingToggle}
                    </label>
                  </Field>
                  <Field as="div" className="col-span-2 gap-1.5" label={messages.careerColumnRole} error={rowErrors.role}>
                    <Input value={career.role} onChange={(event) => updateCareer(career.key, { role: event.target.value })} disabled={locked} data-testid={`engineer-career-role-${career.key}`} />
                  </Field>
                  <Field as="div" className="col-span-2 gap-1.5" label={messages.careerColumnTechnologies}>
                    <Input value={career.technologies} onChange={(event) => updateCareer(career.key, { technologies: event.target.value })} disabled={locked} data-testid={`engineer-career-technologies-${career.key}`} />
                  </Field>
                </div>
                <Field as="div" className="gap-1.5" label={messages.careerColumnDescription} error={rowErrors.description}>
                  <Textarea rows={2} value={career.description} onChange={(event) => updateCareer(career.key, { description: event.target.value })} disabled={locked} data-testid={`engineer-career-description-${career.key}`} />
                </Field>
                <div className="flex justify-end">
                  <Button type="button" variant="ghost" size="sm" onClick={() => update({ careers: values.careers.filter((item) => item.key !== career.key) })} disabled={locked} data-testid={`engineer-career-remove-${career.key}`}>
                    <Icon name="trash" size="sm" />
                    {messages.careerRemove}
                  </Button>
                </div>
              </div>
            );
          })}
          <div>
            <Button type="button" variant="secondary" size="sm" onClick={addCareer} disabled={locked} data-testid="engineer-career-add">
              <Icon name="plus" size="sm" />
              {messages.careerAdd}
            </Button>
          </div>
          <Item review={review} field="careerSummary" label={t('engineers.careerSummary.label')} help={t('engineers.careerSummary.hint')}>
            <Textarea rows={3} value={values.careerSummary ?? ''} placeholder={t('engineers.intake.placeholder.careerSummary')} onChange={(event) => update({ careerSummary: event.target.value })} disabled={locked || summaryGeneration === 'RUNNING'} data-testid="engineer-career-summary" />
          </Item>
          {/* ✅ 2026-12-03（宮田の指示）: 入力した経歴から経歴サマリを AI で作る（欄の内容を置き換える。登録するまで保存しない）。 */}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => { void generateSummary(); }}
              disabled={locked || (careers.length === 0 && skillCount === 0)}
              loading={summaryGeneration === 'RUNNING'}
              loadingLabel={t('engineers.intake.summaryAi.running')}
              data-testid="engineer-career-summary-ai"
            >
              <Icon name="sparkles" size="sm" />
              {t('engineers.intake.summaryAi.button')}
            </Button>
            {summaryGeneration === 'IDLE' || summaryGeneration === 'RUNNING' ? (
              <span className="text-xs text-fg-muted">{t('engineers.intake.summaryAi.hint')}</span>
            ) : (
              <span role="status" className={cn('text-xs', summaryGeneration === 'DONE' ? 'text-fg-muted' : 'text-danger')} data-testid="engineer-career-summary-ai-status">
                {t(`engineers.intake.summaryAi.${summaryGeneration}`)}
              </span>
            )}
          </div>
        </div>
      </details>

      {/* メモ */}
      <section className="border-t border-border pt-5" data-testid="engineer-section-memo">
        <SectionTitle icon="file-text" title={t('engineers.intake.section.memo')} />
        <div className="grid grid-cols-1 gap-x-4 gap-y-4 @2xl:grid-cols-2">
          <Item review={review} field="publicMemo" label={t('engineers.publicMemo.label')} help={t('engineers.publicMemo.hint')}>
            <Textarea rows={3} value={values.publicMemo ?? ''} placeholder={t('engineers.intake.placeholder.publicMemo')} onChange={(event) => update({ publicMemo: event.target.value })} disabled={locked} data-testid="engineer-public-memo" />
            <span className="inline-flex items-center gap-1 text-xs text-fg-muted"><Icon name="eye" size="sm" />{t('engineers.intake.publicMemoScope')}</span>
          </Item>
          <Item review={review} field="internalMemo" label={t('engineers.internalMemo.label')} help={t('engineers.internalMemo.hint')}>
            <Textarea rows={3} value={values.internalMemo ?? ''} onChange={(event) => update({ internalMemo: event.target.value })} disabled={locked} data-testid="engineer-internal-memo" />
            <span className="inline-flex items-center gap-1 text-xs text-fg-muted"><Icon name="lock" size="sm" />{t('engineers.intake.internalMemoScope')}</span>
          </Item>
        </div>
      </section>

      {/* 連絡先 */}
      <details className="group border-t border-border pt-5" open={values.contactEmail !== '' || values.contactPhone !== '' || undefined} data-testid="engineer-section-contact">
        <summary className="cursor-pointer list-none">
          <SectionTitle icon="mail" title={messages.sectionContact} aside={<Icon name="chevron-down" size="sm" className="text-fg-muted group-open:rotate-180" />} />
        </summary>
        <div className="grid grid-cols-1 gap-x-4 gap-y-4 @lg:grid-cols-2">
          <Item review={review} field="contactEmail" label={messages.contactEmailLabel}>
            <Input type="email" value={values.contactEmail} onChange={(event) => update({ contactEmail: event.target.value })} disabled={locked} data-testid="engineer-contact-email" />
          </Item>
          <Item review={review} field="contactPhone" label={messages.contactPhoneLabel}>
            <Input type="tel" value={values.contactPhone} onChange={(event) => update({ contactPhone: event.target.value })} disabled={locked} data-testid="engineer-contact-phone" />
          </Item>
        </div>
        <p className="m-0 mt-2 text-xs text-fg-muted">{messages.contactMinimumNote}</p>
      </details>

      {/* 手動入力ではスキルシートの添付をここで行う（AI のときは左カラムに集約）。 */}
      {mode === 'MANUAL' ? (
        <section className="border-t border-border pt-5" data-testid="engineer-section-documents">
          <SectionTitle icon="file-text" title={messages.documentsTitle} aside={<Help text={messages.uploadScanNotice} />} />
          {fileArea}
        </section>
      ) : null}
    </div>
  );

  // ---------------------------------------------------------------- 確認画面
  const labelOf = (options: readonly SelectOption[], value: string | undefined): string => options.find((option) => option.value === value)?.label ?? '';
  const employmentLabel = t(values.employmentType === 'FREELANCE' ? 'engineers.employmentType.FREELANCE' : 'engineers.employmentType.PROPER');
  const genderLabel = values.gender ? t(ENGINEER_GENDER_MESSAGE_KEYS[values.gender as keyof typeof ENGINEER_GENDER_MESSAGE_KEYS]) : '';
  const residenceLabel = labelOf(prefectureOptions, values.residencePrefecture);
  const station = (values.nearestStation ?? '').trim();
  const workStyleLabel = values.remoteMode === 'PARTIAL_REMOTE' && values.officeDaysPerWeek
    ? labelOf(remoteModeOptions, values.remoteMode).replace('○', values.officeDaysPerWeek)
    : labelOf(remoteModeOptions, values.remoteMode);
  const availabilityLabel = labelOf(availabilityOptions, values.availability);
  const memoEmpty = (values.publicMemo ?? '').trim() === '' && (values.internalMemo ?? '').trim() === '';
  const contactEmpty = values.contactEmail.trim() === '' && values.contactPhone.trim() === '';
  const careersEmpty = careers.length === 0 && (values.careerSummary ?? '').trim() === '';
  const confirmView = (
    <section className="flex flex-col gap-4" data-testid="engineer-confirm" aria-labelledby="engineer-confirm-title">
      <div>
        <h2 id="engineer-confirm-title" className="m-0 text-lg font-semibold text-fg">{t('engineers.intake.confirmTitle')}</h2>
        <p className="m-0 mt-1 text-cell text-fg-muted">{t('engineers.intake.confirm.lead')}</p>
      </div>

      {/* 人材サマリ（主要情報 + 主要な営業情報 4 項目） */}
      <Card className="flex flex-col gap-4 p-5 2xl:flex-row 2xl:items-center 2xl:gap-8" data-testid="engineer-confirm-summary">
        <div className="flex min-w-0 items-start gap-4 2xl:w-md 2xl:shrink-0">
          <Avatar size="lg" initials={avatarText(values.initials ?? '', values.displayName)} title={values.displayName} testId="engineer-confirm-avatar" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
              <span className="truncate text-lg text-fg" data-testid="engineer-confirm-name">{values.displayName}</span>
              <span className={cn('text-cell', values.initials ? 'text-fg-muted' : 'text-fg-placeholder')}>{values.initials ? values.initials : '—'}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-cell text-fg-muted">
              <StatusBadge entity="engineer" state={values.availability as EngineerBadgeState} label={availabilityLabel} />
              <span>{employmentLabel}</span>
              <span className={genderLabel === '' ? 'text-fg-placeholder' : undefined}>{genderLabel === '' ? `${t('engineers.gender.label')} —` : genderLabel}</span>
              <span className={cn('inline-flex items-center gap-1', residenceLabel === '' && station === '' ? 'text-fg-placeholder' : undefined)}>
                <Icon name="map-pin" size="sm" />
                {residenceLabel === '' && station === '' ? `${t('engineers.residence.label')} —` : [residenceLabel, station].filter((part) => part !== '').join('・')}
              </span>
            </div>
          </div>
        </div>
        <dl className="m-0 grid min-w-0 flex-1 grid-cols-2 gap-x-6 gap-y-3 rounded-md bg-bg-subtle px-4 py-3 lg:grid-cols-4" data-testid="engineer-confirm-metrics">
          <Metric label={t('engineers.intake.unitPriceMonthly')} value={yenToMan(values.unitPrice)} unit={t('engineers.intake.manYen')} testKey="price" />
          <Metric label={messages.availableFromLabel} value={values.availableFrom === '' ? '' : slashDate(values.availableFrom)} testKey="from" />
          <Metric label={t('engineers.intake.utilization')} value={values.utilizationRate ?? ''} unit="%" testKey="utilization" />
          <Metric label={t('engineers.workStyle.label')} value={workStyleLabel} testKey="workstyle" />
        </dl>
      </Card>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        {/* スキル */}
        <ConfirmSection title={messages.sectionSkills} icon="list-checks" count={skillCount} empty={skillCount === 0} testKey="skills">
          {skillCount === 0 ? <p className="m-0 text-cell text-fg-placeholder">—</p> : (
            <Table data-testid="engineer-confirm-skill-table">
              <TableHeader>
                <TableRow>
                  <TableHead>{t('engineers.intake.skillCategory')}</TableHead>
                  <TableHead>{messages.skillColumnSkill}</TableHead>
                  <TableHead className="text-right">{messages.skillColumnYears}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {values.skills.map((skill) => (
                  <TableRow key={skill.skillId}>
                    <TableCell className="text-fg-muted">{categoryLabel(categoryOf.get(skill.skillId) ?? '')}</TableCell>
                    <TableCell className="font-medium">{skill.name}</TableCell>
                    <TableCell className="text-right tabular-nums">{skill.yearsOfExperience || '0'}<span className="ml-1 text-xs text-fg-muted">{t('engineers.intake.yearsUnit')}</span></TableCell>
                  </TableRow>
                ))}
                {freeSkills.map((skill) => (
                  <TableRow key={`free-${skill.label}`}>
                    <TableCell><Badge variant="neutral" shape="outline">{t('engineers.intake.skillFreeCategory')}</Badge></TableCell>
                    <TableCell className="font-medium">{skill.label}</TableCell>
                    <TableCell className="text-right tabular-nums">{skill.yearsOfExperience || '0'}<span className="ml-1 text-xs text-fg-muted">{t('engineers.intake.yearsUnit')}</span></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </ConfirmSection>

        {/* 営業条件 */}
        <ConfirmSection title={t('engineers.intake.confirm.sales')} icon="briefcase" testKey="sales">
          <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-3">
            <Value label={messages.availabilityLabel} value={availabilityLabel} />
            <Value label={t('engineers.employmentType.label')} value={employmentLabel} />
            <Value label={t('engineers.intake.unitPriceMonthly')} value={values.unitPrice === '' ? '' : `${yenToMan(values.unitPrice)}${t('engineers.intake.manYen')}`} />
            <Value label={t('engineers.workStyle.label')} value={workStyleLabel} />
            <Value label={messages.preferenceNoteLabel} value={values.preferenceNote} className="col-span-2" />
          </dl>
        </ConfirmSection>
      </div>

      {/* 経歴情報（全幅） */}
      <ConfirmSection title={t('engineers.intake.confirm.careers')} icon="scroll-text" count={careers.length} empty={careersEmpty} testKey="careers">
        {careers.length === 0 ? <p className="m-0 text-cell text-fg-placeholder" data-testid="engineer-confirm-career-empty">{messages.careerEmpty}</p> : (
          <ol className="m-0 flex list-none flex-col divide-y divide-border p-0">
            {careers.map((career) => (
              <li key={career.key} className="grid grid-cols-1 gap-x-6 gap-y-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[11rem_minmax(0,1fr)]" data-testid="engineer-confirm-career-row">
                <span className="text-cell text-fg-muted tabular-nums">
                  {career.periodFrom === '' ? '—' : slashDate(career.periodFrom)}〜{career.ongoing ? t('engineers.intake.confirm.present') : career.periodTo === '' ? '' : slashDate(career.periodTo)}
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className={cn('text-body', career.role.trim() === '' ? 'text-fg-placeholder' : 'font-medium text-fg')}>{career.role.trim() === '' ? '—' : career.role}</span>
                  {career.description.trim() === '' ? null : <p className="m-0 whitespace-pre-wrap break-words text-body text-fg">{career.description}</p>}
                  {career.technologies.trim() === '' ? null : <p className="m-0 text-cell text-fg-muted">{messages.careerColumnTechnologies}: {career.technologies}</p>}
                </div>
              </li>
            ))}
          </ol>
        )}
        <dl className="m-0 border-t border-border pt-3">
          <Value label={t('engineers.careerSummary.label')} value={values.careerSummary ?? ''} />
        </dl>
      </ConfirmSection>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        {/* 添付書類 */}
        <ConfirmSection title={t('engineers.intake.confirm.documents')} icon="file-text" count={files.length} empty={files.length === 0} testKey="documents">
          {files.length === 0 ? <p className="m-0 text-cell text-fg-placeholder">—</p> : (
            <ul className="m-0 flex list-none flex-col divide-y divide-border p-0">
              {files.map((entry) => (
                <li key={entry.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0" data-testid="engineer-confirm-document">
                  <Icon name={/\.(xlsx|csv)$/i.test(entry.file.name) ? 'file-spreadsheet' : 'file-text'} size="md" className="shrink-0 text-fg-muted" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-body font-medium text-fg">{entry.file.name}</span>
                    <span className="text-xs text-fg-muted tabular-nums">{fileSize(entry.file.size)}</span>
                  </span>
                  {/* 🔴 登録前はウイルス検査をしていない。開く・ダウンロードは出さない（`CLAUDE.md` §3.4）。 */}
                  {isSkillSheetType(entry.file.type)
                    ? <Badge variant="neutral" shape="outline"><Icon name="clock" size="sm" />{t('engineers.intake.confirm.scanPending')}</Badge>
                    : <span className="text-xs text-fg-muted">{t('engineers.intake.file.notSaved')}</span>}
                </li>
              ))}
            </ul>
          )}
        </ConfirmSection>

        {/* 公開メモ・内部メモ */}
        <ConfirmSection title={t('engineers.intake.confirm.memos')} icon="file-text" empty={memoEmpty} testKey="memos">
          <dl className="m-0 grid grid-cols-1 gap-4 2xl:grid-cols-2">
            <Value
              label={t('engineers.publicMemo.label')}
              value={values.publicMemo ?? ''}
            />
            <Value
              label={<>{t('engineers.internalMemo.label')}<span className="ml-2 text-warning">{t('engineers.intake.confirm.private')}</span></>}
              value={values.internalMemo ?? ''}
            />
          </dl>
        </ConfirmSection>
      </div>

      {/* 連絡先（優先度の低い補足。最下部） */}
      <ConfirmSection title={messages.sectionContact} titleNote={t('engineers.intake.confirm.private')} icon="mail" empty={contactEmpty} testKey="contact">
        <dl className="m-0 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Value label={messages.contactEmailLabel} value={values.contactEmail} />
          <Value label={messages.contactPhoneLabel} value={values.contactPhone} />
        </dl>
      </ConfirmSection>
    </section>
  );

  // ---------------------------------------------------------------- 画面

  return (
    <form method="post" noValidate onSubmit={(event) => void register(event)} data-testid="engineer-form" data-mode="CREATE" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="m-0 text-title font-semibold text-fg">{t('engineers.new.title')}</h1>
        <StageBar stage={stage} />
      </div>

      {createdWithoutSheet !== null ? (
        <div role="alert" className="flex flex-col gap-2 rounded-md border border-warning-border bg-warning-bg p-3 text-body text-fg" data-testid="engineer-created-sheet-failed">
          <p className="m-0">{t('engineers.intake.sheetFailed')}</p>
          <p className="m-0 flex flex-wrap gap-4">
            <Link className={SECONDARY_LINK_CLASSES} href={`/engineers/${createdWithoutSheet}/skill-sheets`}>{t('engineers.intake.sheetRetry')}</Link>
            <Link className={SECONDARY_LINK_CLASSES} href={`/engineers/${createdWithoutSheet}`}>{t('engineers.intake.openCreated')}</Link>
          </p>
        </div>
      ) : null}
      {saveError ? <p role="alert" className="m-0 text-body text-danger" data-testid="engineer-form-error">{messages.saveError}</p> : null}

      {stage === 'confirm' ? confirmView : (
        <>
          {/* ✅ 2026-12-03（宮田の指示）: 入力モードはセグメントコントロール（共通部品の `track`）。説明は直下に 1 行だけ。 */}
          <div className="flex flex-col gap-1" data-testid="engineer-registration-mode">
            <div className="w-full sm:w-96">
              <SegmentedControl
                appearance="track"
                value={mode === 'AI' ? 'ai' : 'manual'}
                options={[
                  { value: 'ai', label: t('engineers.intake.mode.ai.title'), icon: 'sparkles' },
                  { value: 'manual', label: t('engineers.intake.mode.manual.title'), icon: 'pencil' },
                ]}
                onChange={(next) => setMode(next === 'manual' ? 'MANUAL' : 'AI')}
                label={t('engineers.intake.modeLabel')}
                testIdPrefix="engineer-registration-mode-"
              />
            </div>
            <p className="m-0 text-xs text-fg-muted" data-testid="engineer-registration-mode-note">{t(mode === 'AI' ? 'engineers.intake.mode.ai.body' : 'engineers.intake.mode.manual.body')}</p>
          </div>

          <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
            {mode === 'AI' ? sourceColumn : null}
            <div className="@container flex min-w-0 flex-1 flex-col gap-4 rounded-md border border-border bg-bg p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 text-body font-semibold text-fg">{mode === 'AI' ? t('engineers.intake.formStep') : t('engineers.intake.formStepManual')}</h2>
                {summary !== null && mode === 'AI' ? (
                  <p className="m-0 flex flex-wrap items-center gap-x-2 text-xs text-fg-muted" data-testid="engineer-intake-summary">
                    <span className="inline-flex items-center gap-1 font-semibold text-success"><Icon name="circle-check" size="sm" />{t('engineers.intake.analyzed')}</span>
                    <span aria-hidden="true">｜</span>
                    <span>{t('engineers.intake.filledCount').replace('{count}', String(aiFilled.size))}</span>
                    <span aria-hidden="true">｜</span>
                    <span className={reviewCount > 0 ? 'font-semibold text-warning' : undefined}>{t('engineers.intake.reviewCount').replace('{count}', String(reviewCount))}</span>
                  </p>
                ) : null}
              </div>
              {summary?.skillCheckUnavailable ? <p className="m-0 text-xs text-fg-muted">{t('engineers.intake.review.skillCheckUnavailable')}</p> : null}
              {reviewPanel}
              {form}
            </div>
          </div>
        </>
      )}

      {/* 固定のアクションバー（スクロールしても操作できる）。 */}
      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-bg px-4 py-3" data-testid="engineer-action-bar">
        <p className="m-0 flex flex-wrap items-center gap-x-2 text-cell text-fg-muted tabular-nums" data-testid="engineer-action-status">
          <span className={nameFilled ? 'text-fg' : 'font-semibold text-danger'}>{t('engineers.intake.footerRequired').replace('{count}', nameFilled ? '1' : '0')}</span>
          <span aria-hidden="true">｜</span>
          <span>{t('engineers.intake.footerSkills').replace('{count}', String(skillCount))}</span>
          <span aria-hidden="true">｜</span>
          <span>{t('engineers.intake.footerCareers').replace('{count}', String(careers.length))}</span>
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <a className={SECONDARY_LINK_CLASSES} href={cancelHref} data-testid="engineer-cancel">{messages.cancel}</a>
          {stage === 'confirm' ? (
            <>
              <Button type="button" variant="secondary" onClick={() => setStage('input')} disabled={submitting} data-testid="engineer-confirm-back">{t('engineers.intake.confirmBack')}</Button>
              <Button type="submit" loading={submitting} loadingLabel={messages.saving} data-testid="engineer-submit">{t('engineers.intake.register')}</Button>
            </>
          ) : (
            <Button type="submit" data-testid="engineer-to-confirm">{t('engineers.intake.toConfirm')}</Button>
          )}
        </div>
      </div>
    </form>
  );
}
