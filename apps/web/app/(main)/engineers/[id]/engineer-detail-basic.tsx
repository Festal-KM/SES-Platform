'use client';
// apps/web/app/(main)/engineers/[id]/engineer-detail-basic.tsx
// ✅ 2026-12-04（docs/04 §S-006 改訂 51）: 編集単位「基本情報」= プロフィールヘッダー + 基本情報カード + 経歴サマリ。
//
// 🔴 ヘッダーの「編集」で入る。**閲覧時の並びのまま、値だけを入力部品に替える**（別ページへ移らない）。
//    編集中はヘッダーの操作が「キャンセル」「保存」になる。
// 🔴 編集できる項目と読むだけの項目を分ける: 所属区分（取引先の人材）は「変更できません」と添えて文字のまま。
//    連絡先・経歴サマリの AI 下書きは `S-007`（三点リーダーの「すべての項目を編集」）に残す。
// 🔴 保存は変わった項目だけを `PATCH` に載せる（#16 は「未指定 = 変更しない」）。
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { t } from '@ses/i18n';
import { Badge, Button, CARD_ACTION_LINK_CLASSES, Card, Input, Select, Textarea, cn } from '@ses/ui';
import {
  engineerBasicGrid,
  engineerProfileFacts,
  engineerProfileSubline,
  type EngineerInfoRow,
} from '../../../../lib/engineers/detail-profile';
import type { EngineerDetailView } from '../../../../lib/engineers/service';
import { ExpandableText } from '../../../_components/expandable-text';
import { EngineerDetailMoreMenu, type DropdownMenuItems } from './engineer-detail-client';
import { AvailabilityMenu, useEngineerEdit, useReportDirty } from './engineer-detail-edit';
import { basicPatch, numberOrNull, orNull, type BasicDraft } from '../../../../lib/engineers/detail-edit-payload';
import { SectionCard } from './section-card';

export type Option = { readonly value: string; readonly label: string };

export type EngineerBasicOptions = {
  readonly availability: readonly Option[];
  readonly prefecture: readonly Option[];
  readonly remoteMode: readonly Option[];
  readonly employmentType: readonly Option[];
  readonly gender: readonly Option[];
};

const FORM_ID = 'engineer-detail-basic-form';


function toDraft(view: EngineerDetailView): BasicDraft {
  const price = view.unitPriceMax ?? view.unitPriceMin;
  return {
    displayName: view.displayName,
    unitPrice: price === null ? '' : String(price),
    availableFrom: view.availableFrom ?? '',
    prefecture: view.prefecture ?? '',
    remoteMode: view.remoteMode ?? '',
    officeDaysPerWeek: view.officeDaysPerWeek == null ? '' : String(view.officeDaysPerWeek),
    employmentType: view.employmentType ?? '',
    initials: view.initials ?? '',
    gender: view.gender ?? '',
    residencePrefecture: view.residencePrefecture ?? '',
    nearestStation: view.nearestStation ?? '',
    preferenceNote: view.preferenceNote ?? '',
    careerSummary: view.careerSummary ?? '',
  };
}

/** 下書きを閲覧の形に戻す（読むだけの行が編集中の値を映すため）。 */
function previewView(view: EngineerDetailView, draft: BasicDraft): EngineerDetailView {
  const price = numberOrNull(draft.unitPrice);
  return {
    ...view,
    unitPriceMin: price,
    unitPriceMax: price,
    availableFrom: orNull(draft.availableFrom),
    prefecture: orNull(draft.prefecture) as EngineerDetailView['prefecture'],
    remoteMode: orNull(draft.remoteMode) as EngineerDetailView['remoteMode'],
    officeDaysPerWeek: draft.remoteMode === 'PARTIAL_REMOTE' ? numberOrNull(draft.officeDaysPerWeek) : null,
  };
}

// ============================================================================
// 場（ヘッダーとタブの中のカードが同じ下書きを見る）
// ============================================================================

type BasicContext = {
  readonly view: EngineerDetailView;
  readonly draft: BasicDraft;
  readonly update: (key: keyof BasicDraft, value: string) => void;
  readonly editing: boolean;
  readonly invalidName: boolean;
  readonly ownershipLabel: string;
  readonly canUseResidence: boolean;
  readonly options: EngineerBasicOptions;
};

const BasicReactContext = createContext<BasicContext | null>(null);

function useBasic(): BasicContext {
  const value = useContext(BasicReactContext);
  if (value === null) throw new Error('EngineerBasicEditor の外で使われました');
  return value;
}

/**
 * 基本情報の編集の場。`<form>` は 1 つ（ヘッダーとカードの入力は `form` 属性でこれに属する —— Enter で保存できる）。
 */
export function EngineerBasicEditor({
  view,
  ownershipLabel,
  canUseResidence,
  options,
  children,
}: {
  readonly view: EngineerDetailView;
  readonly ownershipLabel: string;
  readonly canUseResidence: boolean;
  readonly options: EngineerBasicOptions;
  readonly children: ReactNode;
}) {
  const session = useEngineerEdit();
  const editing = session.active === 'basic';
  const base = useMemo(() => toDraft(view), [view]);
  const [draft, setDraft] = useState<BasicDraft>(base);
  const [invalidName, setInvalidName] = useState(false);
  useEffect(() => {
    if (editing) {
      setDraft(base);
      setInvalidName(false);
    }
  }, [editing, base]);
  const dirty = editing && (Object.keys(base) as (keyof BasicDraft)[]).some((key) => base[key] !== draft[key]);
  useReportDirty('basic', dirty);

  const value: BasicContext = {
    view,
    draft,
    update: (key, value) => {
      setDraft((current) => ({ ...current, [key]: value }));
      if (key === 'displayName') setInvalidName(false);
    },
    editing,
    invalidName,
    ownershipLabel,
    canUseResidence,
    options,
  };

  return (
    <>
      <form
        id={FORM_ID}
        method="post"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const patch = basicPatch(base, draft, canUseResidence);
          if (patch === null) {
            setInvalidName(true);
            return;
          }
          void session.save(patch);
        }}
      />
      <BasicReactContext.Provider value={value}>{children}</BasicReactContext.Provider>
    </>
  );
}

// ============================================================================
// プロフィールヘッダー
// ============================================================================

export function EngineerProfileHeader({ moreItems }: { readonly moreItems: DropdownMenuItems }) {
  const session = useEngineerEdit();
  const { view, draft, update, editing, invalidName, ownershipLabel, options } = useBasic();
  const shown = editing ? previewView(view, draft) : view;
  const facts = engineerProfileFacts(shown);
  const subline = engineerProfileSubline(view);
  const ownershipText = engineerBasicGrid(view, ownershipLabel).left[0]?.value ?? ownershipLabel;

  return (
    <Card className={cn('mb-4', editing && 'bg-brand-bg')} data-testid="engineer-detail-profile" data-editing={editing ? 'true' : 'false'}>
      {/* 編集中は値の欄が高くなるので上揃え。狭い幅では操作を上に、氏名の欄を全幅にする（入力が潰れないように）。 */}
      <div className={cn('flex flex-wrap items-start gap-4 px-5 py-4 xl:flex-nowrap xl:gap-4', !editing && 'xl:items-center')}>
        {/* 1 行目 = 氏名と稼働状況、2 行目 = 所属区分・イニシャル・性別。 */}
        <div className={cn('min-w-0 xl:order-1 xl:flex-none xl:basis-68', editing ? 'order-2 basis-full' : 'order-1 flex-1')}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {editing ? (
              <div className="min-w-0 flex-1">
                <Input
                  form={FORM_ID}
                  value={draft.displayName}
                  onChange={(event) => update('displayName', event.currentTarget.value)}
                  aria-label={t('engineers.displayName.label')}
                  aria-invalid={invalidName}
                  data-testid="engineer-detail-basic-input-displayName"
                />
                {invalidName ? <p role="alert" className="m-0 mt-1 text-xs text-danger">{t('engineers.detail.edit.nameRequired')}</p> : null}
              </div>
            ) : (
              <h1 className="m-0 min-w-0 break-words text-title font-semibold text-fg" data-testid="engineer-detail-name">
                {view.displayName}
              </h1>
            )}
            <AvailabilityMenu
              availability={view.availability}
              label={options.availability.find((option) => option.value === view.availability)?.label ?? ''}
              options={options.availability}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-body text-fg-muted">
            <Badge variant="neutral" shape="outline" data-testid="engineer-detail-ownership">
              {ownershipText}
            </Badge>
            {subline === null ? null : <span data-testid="engineer-detail-profile-subline">{subline}</span>}
          </div>
        </div>

        {/* 🔴 移動中に見る値（`CLAUDE.md` §13.3）。モバイルでも折りたたまず、2 列に折り返す。 */}
        <dl
          className={cn(
            'order-3 m-0 grid min-w-0 basis-full xl:order-2 xl:flex-1 xl:basis-auto xl:border-l xl:border-border xl:pl-4',
            // 編集中は 2×2 の格子（入力欄が横に流れて 3 段にならないように）。
            editing ? 'grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2' : 'grid-cols-2 gap-x-3 gap-y-3 md:flex md:flex-wrap md:items-start md:gap-x-2',
          )}
          data-testid="engineer-detail-headline"
        >
          {facts.map((fact, index) => (
            <div key={fact.key} className={cn('min-w-0', !editing && index > 0 && 'md:border-l md:border-border md:pl-3')}>
              <dt className="text-xs text-fg-muted">{fact.label}</dt>
              {editing ? (
                <dd className="m-0 mt-1">
                  <HeaderInput factKey={fact.key} />
                </dd>
              ) : (
                <dd
                  className={cn('m-0 mt-1 break-words md:whitespace-nowrap', fact.unset ? 'text-body text-fg-muted' : 'text-lg font-semibold text-fg')}
                  data-testid={`engineer-detail-headline-${fact.key}`}
                >
                  {fact.value}
                </dd>
              )}
            </div>
          ))}
        </dl>

        <div className={cn('flex shrink-0 items-center gap-2 xl:order-3 xl:self-start', editing ? 'order-1 ml-auto' : 'order-2')}>
          {editing ? (
            <>
              <Button type="button" variant="secondary" disabled={session.saving} onClick={() => session.end()} data-testid="engineer-detail-basic-cancel">
                {t('engineers.detail.edit.cancel')}
              </Button>
              <Button
                type="submit"
                form={FORM_ID}
                variant="primary"
                disabled={session.saving}
                aria-busy={session.saving}
                data-testid="engineer-detail-basic-save"
              >
                {session.saving ? t('engineers.detail.edit.saving') : t('engineers.detail.edit.save')}
              </Button>
            </>
          ) : (
            <>
              {session.canEdit ? (
                <Button type="button" variant="secondary" onClick={() => session.begin('basic')} data-testid="engineer-detail-edit-link">
                  {t('engineers.detail.action.edit')}
                </Button>
              ) : null}
              <EngineerDetailMoreMenu items={moreItems} label={t('engineers.detail.action.more')} />
            </>
          )}
        </div>
      </div>
      {editing && session.error !== '' ? (
        <p role="alert" className="m-0 px-5 pb-4 text-cell text-danger" data-testid="engineer-detail-edit-error">
          {session.error}
        </p>
      ) : null}
    </Card>
  );
}

function HeaderInput({ factKey }: { readonly factKey: 'unitPrice' | 'availableFrom' | 'prefecture' | 'remoteMode' }) {
  const { draft, update, options } = useBasic();
  if (factKey === 'unitPrice') {
    return (
      <span className="flex items-center gap-1">
        <Input
          form={FORM_ID}
          type="number"
          inputMode="numeric"
          min={0}
          step={10000}
          className="w-32"
          value={draft.unitPrice}
          onChange={(event) => update('unitPrice', event.currentTarget.value)}
          aria-label={t('engineers.unitPrice.label')}
          data-testid="engineer-detail-basic-input-unitPrice"
        />
        <span className="text-cell text-fg-muted">{t('engineers.unitPrice.unit')}</span>
      </span>
    );
  }
  if (factKey === 'availableFrom') {
    return (
      <Input
        form={FORM_ID}
        type="date"
        className="w-40"
        value={draft.availableFrom}
        onChange={(event) => update('availableFrom', event.currentTarget.value)}
        aria-label={t('engineers.availableFrom.label')}
        data-testid="engineer-detail-basic-input-availableFrom"
      />
    );
  }
  if (factKey === 'prefecture') {
    return (
      <Select
        form={FORM_ID}
        className="w-32"
        value={draft.prefecture}
        onChange={(event) => update('prefecture', event.currentTarget.value)}
        aria-label={t('engineers.detail.profile.prefecture')}
        data-testid="engineer-detail-basic-input-prefecture"
      >
        <option value="">{t('engineers.detail.unset')}</option>
        {options.prefecture.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </Select>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Select
        form={FORM_ID}
        className="w-full sm:w-48"
        value={draft.remoteMode}
        onChange={(event) => update('remoteMode', event.currentTarget.value)}
        aria-label={t('engineers.workStyle.label')}
        data-testid="engineer-detail-basic-input-remoteMode"
      >
        <option value="">{t('engineers.detail.unset')}</option>
        {options.remoteMode.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </Select>
      {draft.remoteMode === 'PARTIAL_REMOTE' ? (
        <span className="flex items-center gap-1">
          <Input
            form={FORM_ID}
            type="number"
            min={1}
            max={5}
            className="w-16"
            value={draft.officeDaysPerWeek}
            onChange={(event) => update('officeDaysPerWeek', event.currentTarget.value)}
            aria-label={t('engineers.officeDays.label')}
            data-testid="engineer-detail-basic-input-officeDaysPerWeek"
          />
          <span className="text-cell text-fg-muted">{t('engineers.officeDays.unit')}</span>
        </span>
      ) : null}
    </span>
  );
}

// ============================================================================
// 基本情報カード / 経歴サマリ
// ============================================================================

function InfoRows({ rows }: { readonly rows: readonly EngineerInfoRow[] }) {
  return (
    <dl className="m-0">
      {rows.map((row) => (
        <div key={row.key} className="flex gap-3 border-b border-border-row py-2 last:border-b-0">
          <dt className="w-28 shrink-0 text-body text-fg-muted">{row.label}</dt>
          <dd
            className={cn('m-0 min-w-0 whitespace-pre-wrap break-words text-body', row.unset ? 'text-fg-muted' : 'text-fg')}
            data-testid={`engineer-detail-basic-${row.key}`}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** 編集中の 1 行（ラベル + 入力）。`readOnly` は編集できない項目（文字のまま + 「変更できません」）。 */
function EditRow({ label, children, note }: { readonly label: string; readonly children: ReactNode; readonly note?: string }) {
  return (
    <div className="flex items-start gap-3 border-b border-border-row py-2 last:border-b-0">
      <span className="w-28 shrink-0 pt-2 text-body text-fg-muted">{label}</span>
      <div className="min-w-0 flex-1">
        {children}
        {note === undefined ? null : <p className="m-0 mt-1 text-xs text-fg-muted">{note}</p>}
      </div>
    </div>
  );
}

function ReadOnlyValue({ value }: { readonly value: string }) {
  return (
    <p className="m-0 flex flex-wrap items-center gap-2 pt-2 text-body text-fg">
      {value}
      <span className="text-xs text-fg-muted">{t('engineers.detail.edit.readOnly')}</span>
    </p>
  );
}

export function EngineerBasicInfoCard({ collectionScope }: { readonly collectionScope: string }) {
  const { view, draft, update, editing, ownershipLabel, canUseResidence, options } = useBasic();
  const grid = engineerBasicGrid(editing ? previewView(view, draft) : view, ownershipLabel);

  return (
    <SectionCard title={t('engineers.detail.section.basic')} section="basic" editing={editing}>
      {editing ? (
        <>
          <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
            <div>
              <EditRow label={t('engineers.ownership.label')}>
                {canUseResidence ? (
                  <Select
                    form={FORM_ID}
                    value={draft.employmentType || 'PROPER'}
                    onChange={(event) => update('employmentType', event.currentTarget.value)}
                    aria-label={t('engineers.employmentType.label')}
                    data-testid="engineer-detail-basic-input-employmentType"
                  >
                    {options.employmentType.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </Select>
                ) : (
                  <ReadOnlyValue value={grid.left[0]?.value ?? ownershipLabel} />
                )}
              </EditRow>
              <EditRow label={t('engineers.initials.label')} note={t('engineers.initials.hint')}>
                <Input
                  form={FORM_ID}
                  value={draft.initials}
                  maxLength={10}
                  onChange={(event) => update('initials', event.currentTarget.value)}
                  aria-label={t('engineers.initials.label')}
                  data-testid="engineer-detail-basic-input-initials"
                />
              </EditRow>
              <EditRow label={t('engineers.gender.label')}>
                <Select
                  form={FORM_ID}
                  value={draft.gender}
                  onChange={(event) => update('gender', event.currentTarget.value)}
                  aria-label={t('engineers.gender.label')}
                  data-testid="engineer-detail-basic-input-gender"
                >
                  <option value="">{t('engineers.gender.unset')}</option>
                  {options.gender.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </Select>
              </EditRow>
            </div>
            <div>
              {canUseResidence ? (
                <>
                  <EditRow label={t('engineers.list.column.residence')}>
                    <Select
                      form={FORM_ID}
                      value={draft.residencePrefecture}
                      onChange={(event) => update('residencePrefecture', event.currentTarget.value)}
                      aria-label={t('engineers.list.column.residence')}
                      data-testid="engineer-detail-basic-input-residencePrefecture"
                    >
                      <option value="">{t('engineers.detail.unset')}</option>
                      {options.prefecture.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </Select>
                  </EditRow>
                  <EditRow label={t('engineers.nearestStation.label')}>
                    <Input
                      form={FORM_ID}
                      value={draft.nearestStation}
                      placeholder={t('engineers.nearestStation.placeholder')}
                      onChange={(event) => update('nearestStation', event.currentTarget.value)}
                      aria-label={t('engineers.nearestStation.label')}
                      data-testid="engineer-detail-basic-input-nearestStation"
                    />
                  </EditRow>
                </>
              ) : null}
              {/* 勤務地・勤務形態はヘッダーの欄で直す（ここは編集中の値を映すだけ）。 */}
              <InfoRows rows={grid.right.filter((row) => row.key === 'prefecture' || row.key === 'remoteMode')} />
            </div>
          </div>
          <div className="mt-1 border-t border-border-row pt-1">
            <EditRow label={t('engineers.preferenceNote.label')}>
              <Textarea
                form={FORM_ID}
                rows={3}
                value={draft.preferenceNote}
                onChange={(event) => update('preferenceNote', event.currentTarget.value)}
                aria-label={t('engineers.preferenceNote.label')}
                data-testid="engineer-detail-basic-input-preferenceNote"
              />
            </EditRow>
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
            <InfoRows rows={grid.left} />
            <InfoRows rows={grid.right} />
          </div>
          {grid.wide === null ? null : (
            <div className="mt-1 border-t border-border-row pt-3">
              <InfoRows rows={[grid.wide]} />
            </div>
          )}
        </>
      )}
      {/* 🔴 `BR-52` / `F-008 AC-1`: 集めていない情報を明示する。 */}
      <p className="mt-3 mb-0 text-xs text-fg-muted" data-testid="engineer-detail-collection-scope">
        {collectionScope}
      </p>
    </SectionCard>
  );
}

export function EngineerCareerSummaryCard() {
  const session = useEngineerEdit();
  const { view, draft, update, editing } = useBasic();
  return (
    <SectionCard title={t('engineers.careerSummary.label')} section="career-summary" editing={editing}>
      {editing ? (
        <>
          <Textarea
            form={FORM_ID}
            rows={6}
            value={draft.careerSummary}
            onChange={(event) => update('careerSummary', event.currentTarget.value)}
            aria-label={t('engineers.careerSummary.label')}
            data-testid="engineer-detail-basic-input-careerSummary"
          />
          <p className="m-0 mt-1 text-xs text-fg-muted">{t('engineers.careerSummary.hint')}</p>
        </>
      ) : view.careerSummary ? (
        <ExpandableText
          text={view.careerSummary}
          moreLabel={t('engineers.detail.more')}
          lessLabel={t('engineers.detail.less')}
          data-testid="engineer-detail-basic-careerSummary"
        />
      ) : (
        <p className="m-0 flex flex-wrap items-center gap-3 text-body text-fg-muted">
          {t('engineers.detail.empty.careerSummary')}
          {session.canEdit ? (
            <button type="button" className={CARD_ACTION_LINK_CLASSES} onClick={() => session.begin('basic')}>
              {t('engineers.detail.link.edit')}
            </button>
          ) : null}
        </p>
      )}
    </SectionCard>
  );
}
