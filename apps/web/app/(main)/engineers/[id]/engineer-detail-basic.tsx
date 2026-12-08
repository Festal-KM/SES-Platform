'use client';
// apps/web/app/(main)/engineers/[id]/engineer-detail-basic.tsx
// ✅ 2026-12-04（docs/04 §S-006 改訂 52。宮田の指示「編集はセクション単位で」「人材登録と操作感を揃える」
//    「在住地と最寄駅・連絡先も基本情報に」「勤務地はいらない」「フリーランスは本人希望単価」「BP は所属企業と何社先」）:
//    プロフィールヘッダー（閲覧専用 + 稼働状況のドロップダウン）と、基本情報タブの情報セクション。
//
// 🔴 **編集はセクション単位だけ**。各セクションの右上の「編集」で、そのセクションだけが入力欄になる
//    （ヘッダーに「編集」を置かない = ページ全体を編集する入口を作らない）。
// 🔴 セクションの切り方・項目・語・入力の形（単価は万円、希望勤務形態 + 出社回数 など）は**人材登録と同じ**
//    （`new/engineer-registration.tsx` の 基本情報 / 稼働情報・営業条件 / 連絡先）。
// 🔴 保存は変わった項目だけを `PATCH /api/engineers/{id}`（#16）に載せる（`lib/engineers/detail-edit-payload.ts`）。
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { t } from '@ses/i18n';
import { Badge, Card, Field, Input, Select, Textarea, cn } from '@ses/ui';
import {
  engineerBasicRows,
  engineerConditionRows,
  engineerContactRows,
  engineerProfileFacts,
  engineerProfileSubline,
  type EngineerInfoRow,
} from '../../../../lib/engineers/detail-profile';
import { basicPatch, manToYen, yenToMan, type BasicDraft } from '../../../../lib/engineers/detail-edit-payload';
import type { EngineerDetailView } from '../../../../lib/engineers/service';
import { ExpandableText } from '../../../_components/expandable-text';
import { EngineerDetailMoreMenu, type DropdownMenuItems } from './engineer-detail-client';
import { AvailabilityMenu, EditActions, EditError, useEngineerEdit, useReportDirty, type EngineerEditUnit } from './engineer-detail-edit';
import { SectionCard } from './section-card';
import { CareerSummaryDraftPanel, type CareerSummaryDraftPanelView } from '../_form/career-summary-draft';

export type Option = { readonly value: string; readonly label: string };

export type EngineerBasicOptions = {
  readonly availability: readonly Option[];
  readonly prefecture: readonly Option[];
  readonly remoteMode: readonly Option[];
  readonly employmentType: readonly Option[];
  readonly affiliationKind: readonly Option[];
  readonly commercialTier: readonly Option[];
  readonly gender: readonly Option[];
};

/** 連絡先（編集できるロールにだけ渡す。`null` = セクションを出さない）。 */
export type EngineerContact = { readonly email: string | null; readonly phone: string | null };

/** 詳細が持つ「社内だけの値」（自社の人材をホストが見るときだけ非 null。Issue #254 の既定）。 */
type InternalFields = {
  readonly affiliationKind?: 'OWN' | 'BP' | null;
  readonly affiliationLabel?: string | null;
  readonly commercialTier?: number | null;
  readonly desiredUnitPrice?: number | null;
};

function toDraft(view: EngineerDetailView & InternalFields, contact: EngineerContact | null): BasicDraft {
  const price = view.unitPriceMax ?? view.unitPriceMin;
  const text = (value: string | number | null | undefined): string => (value === null || value === undefined ? '' : String(value));
  return {
    displayName: view.displayName,
    initials: text(view.initials),
    gender: text(view.gender),
    residencePrefecture: text(view.residencePrefecture),
    nearestStation: text(view.nearestStation),
    availability: view.availability,
    availableFrom: text(view.availableFrom),
    utilizationRate: text(view.utilizationRate),
    unitPrice: text(price),
    employmentType: text(view.employmentType),
    affiliationKind: text(view.affiliationKind),
    desiredUnitPrice: text(view.desiredUnitPrice),
    affiliationLabel: text(view.affiliationLabel),
    commercialTier: text(view.commercialTier),
    remoteMode: text(view.remoteMode),
    officeDaysPerWeek: text(view.officeDaysPerWeek),
    preferenceNote: text(view.preferenceNote),
    contactEmail: text(contact?.email),
    contactPhone: text(contact?.phone),
    careerSummary: text(view.careerSummary),
  };
}

// ============================================================================
// 場（セクションが同じ元の値・選択肢を見る）
// ============================================================================

type DetailContext = {
  readonly view: EngineerDetailView & InternalFields;
  readonly base: BasicDraft;
  readonly ownershipText: string;
  readonly canUseResidence: boolean;
  readonly options: EngineerBasicOptions;
};

const DetailReactContext = createContext<DetailContext | null>(null);

function useDetail(): DetailContext {
  const value = useContext(DetailReactContext);
  if (value === null) throw new Error('EngineerDetailProvider の外で使われました');
  return value;
}

export function EngineerDetailProvider({
  view,
  contact,
  ownershipText,
  canUseResidence,
  options,
  children,
}: {
  readonly view: EngineerDetailView;
  readonly contact: EngineerContact | null;
  readonly ownershipText: string;
  readonly canUseResidence: boolean;
  readonly options: EngineerBasicOptions;
  readonly children: ReactNode;
}) {
  const base = useMemo(() => toDraft(view, contact), [view, contact]);
  return (
    <DetailReactContext.Provider value={{ view, base, ownershipText, canUseResidence, options }}>{children}</DetailReactContext.Provider>
  );
}

/**
 * 1 セクションの下書き。編集を始めるたびに元の値から作り直し、変わったら未保存として場に報告する。
 * 保存は `basicPatch`（変わった項目だけ）。
 */
function useSectionDraft(unit: EngineerEditUnit) {
  const session = useEngineerEdit();
  const { base, canUseResidence } = useDetail();
  const editing = session.active === unit;
  const [draft, setDraft] = useState<BasicDraft>(base);
  const [invalidName, setInvalidName] = useState(false);
  useEffect(() => {
    if (editing) {
      setDraft(base);
      setInvalidName(false);
    }
  }, [editing, base]);
  const dirty = editing && (Object.keys(base) as (keyof BasicDraft)[]).some((key) => base[key] !== draft[key]);
  useReportDirty(unit, dirty);
  return {
    session,
    editing,
    draft,
    invalidName,
    update: (patch: Partial<BasicDraft>): void => {
      setDraft((current) => ({ ...current, ...patch }));
      if (patch.displayName !== undefined) setInvalidName(false);
    },
    submit: (): void => {
      const patch = basicPatch(base, draft, canUseResidence);
      if (patch === null) {
        setInvalidName(true);
        return;
      }
      void session.save(patch);
    },
  };
}

// ============================================================================
// プロフィールヘッダー（閲覧専用。稼働状況だけはその場で変えられる）
// ============================================================================

export function EngineerProfileHeader({ moreItems }: { readonly moreItems: DropdownMenuItems }) {
  const { view, ownershipText, options } = useDetail();
  const facts = engineerProfileFacts(view);
  const subline = engineerProfileSubline(view);

  return (
    <Card className="mb-4" data-testid="engineer-detail-profile">
      <div className="flex flex-wrap items-start gap-4 px-5 py-4 xl:flex-nowrap xl:items-center">
        <div className="order-1 min-w-0 flex-1 xl:flex-none xl:basis-68">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="m-0 min-w-0 break-words text-title font-semibold text-fg" data-testid="engineer-detail-name">
              {view.displayName}
            </h1>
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
          className="order-3 m-0 grid min-w-0 basis-full grid-cols-2 gap-x-3 gap-y-3 md:flex md:flex-wrap md:items-start md:gap-x-2 xl:order-2 xl:flex-1 xl:basis-auto xl:border-l xl:border-border xl:pl-4"
          data-testid="engineer-detail-headline"
        >
          {facts.map((fact, index) => (
            <div key={fact.key} className={cn('min-w-0', index > 0 && 'md:border-l md:border-border md:pl-3')}>
              <dt className="text-xs text-fg-muted">{fact.label}</dt>
              <dd
                className={cn('m-0 mt-1 break-words md:whitespace-nowrap', fact.unset ? 'text-body text-fg-muted' : 'text-lg font-semibold text-fg')}
                data-testid={`engineer-detail-headline-${fact.key}`}
              >
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="order-2 flex shrink-0 items-center gap-2 xl:order-3 xl:self-start">
          <EngineerDetailMoreMenu items={moreItems} label={t('engineers.detail.action.more')} />
        </div>
      </div>
    </Card>
  );
}

// ============================================================================
// セクションの部品
// ============================================================================

function InfoRows({ rows }: { readonly rows: readonly EngineerInfoRow[] }) {
  return (
    <dl className="m-0 grid grid-cols-1 gap-x-8 md:grid-cols-2">
      {rows.map((row) => (
        <div
          key={row.key}
          className={cn('flex gap-3 border-b border-border-row py-2', row.key === 'preferenceNote' && 'md:col-span-2')}
        >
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

function WithUnit({ unit, children }: { readonly unit: string; readonly children: ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      {children}
      <span className="shrink-0 text-cell text-fg-muted">{unit}</span>
    </span>
  );
}

/** 選択肢の `<option>`（先頭に「未設定」を置くかどうか）。 */
function Options({ options, unset }: { readonly options: readonly Option[]; readonly unset?: string }) {
  return (
    <>
      {unset === undefined ? null : <option value="">{unset}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </>
  );
}

/** セクションの編集フォーム（入力は登録画面と同じくラベルが上・2 列）。 */
function SectionForm({ id, onSubmit, unit, children }: { readonly id: string; readonly onSubmit: () => void; readonly unit: EngineerEditUnit; readonly children: ReactNode }) {
  return (
    <form
      id={id}
      method="post"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <EditError unit={unit} />
      <div className="grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-2">{children}</div>
    </form>
  );
}

const unsetText = (): string => t('engineers.value.unset');

// ============================================================================
// 基本情報（氏名 / イニシャル / 性別 / 在住地 / 最寄り駅）
// ============================================================================

export function EngineerBasicInfoCard({ collectionScope }: { readonly collectionScope: string }) {
  const { view, canUseResidence, options } = useDetail();
  const { editing, draft, update, submit, invalidName } = useSectionDraft('basic');
  const formId = 'engineer-detail-basic-form';

  return (
    <SectionCard
      title={t('engineers.intake.section.basic')}
      section="basic"
      lead="match"
      editing={editing}
      action={<EditActions unit="basic" formId={formId} testIdPrefix="engineer-detail-basic" />}
    >
      {editing ? (
        <SectionForm id={formId} onSubmit={submit} unit="basic">
          <Field as="div" label={`${t('engineers.displayName.label')} *`} error={invalidName ? t('engineers.detail.edit.nameRequired') : undefined}>
            <Input
              value={draft.displayName}
              onChange={(event) => update({ displayName: event.currentTarget.value })}
              aria-invalid={invalidName}
              data-testid="engineer-detail-basic-input-displayName"
            />
          </Field>
          <Field as="div" label={t('engineers.initials.label')} description={t('engineers.initials.hint')}>
            <Input value={draft.initials} maxLength={10} placeholder="Y.Y" onChange={(event) => update({ initials: event.currentTarget.value })} data-testid="engineer-detail-basic-input-initials" />
          </Field>
          <Field as="div" label={t('engineers.gender.label')}>
            <Select value={draft.gender} onChange={(event) => update({ gender: event.currentTarget.value })} data-testid="engineer-detail-basic-input-gender">
              <Options options={options.gender} unset={t('engineers.gender.unset')} />
            </Select>
          </Field>
          {canUseResidence ? (
            <>
              <Field as="div" label={t('engineers.residence.label')}>
                <Select value={draft.residencePrefecture} onChange={(event) => update({ residencePrefecture: event.currentTarget.value })} data-testid="engineer-detail-basic-input-residencePrefecture">
                  <Options options={options.prefecture} unset={unsetText()} />
                </Select>
              </Field>
              <Field as="div" label={t('engineers.nearestStation.label')}>
                <Input
                  value={draft.nearestStation}
                  maxLength={50}
                  placeholder={t('engineers.nearestStation.placeholder')}
                  onChange={(event) => update({ nearestStation: event.currentTarget.value })}
                  data-testid="engineer-detail-basic-input-nearestStation"
                />
              </Field>
            </>
          ) : null}
        </SectionForm>
      ) : (
        <InfoRows rows={engineerBasicRows(view, canUseResidence)} />
      )}
      {/* 🔴 `BR-52` / `F-008 AC-1`: 集めていない情報を明示する。 */}
      <p className="mt-3 mb-0 text-xs text-fg-muted" data-testid="engineer-detail-collection-scope">
        {collectionScope}
      </p>
    </SectionCard>
  );
}

// ============================================================================
// 稼働情報・営業条件
// ============================================================================

export function EngineerConditionsCard() {
  const { view, ownershipText, canUseResidence, options } = useDetail();
  const { editing, draft, update, submit } = useSectionDraft('conditions');
  const formId = 'engineer-detail-conditions-form';
  const internal = canUseResidence ? internalRows(view, options) : [];

  return (
    <SectionCard
      title={t('engineers.intake.section.conditions')}
      section="conditions"
      editing={editing}
      action={<EditActions unit="conditions" formId={formId} testIdPrefix="engineer-detail-conditions" />}
    >
      {editing ? (
        <SectionForm id={formId} onSubmit={submit} unit="conditions">
          <Field as="div" label={t('engineers.availability.label')}>
            <Select value={draft.availability} onChange={(event) => update({ availability: event.currentTarget.value })} data-testid="engineer-detail-conditions-input-availability">
              <Options options={options.availability} />
            </Select>
          </Field>
          <Field as="div" label={t('engineers.availableFrom.label')}>
            <Input type="date" value={draft.availableFrom} onChange={(event) => update({ availableFrom: event.currentTarget.value })} data-testid="engineer-detail-conditions-input-availableFrom" />
          </Field>
          <Field as="div" label={t('engineers.intake.utilization')}>
            <WithUnit unit="%">
              <Input type="number" inputMode="numeric" min={0} max={100} step={10} value={draft.utilizationRate} onChange={(event) => update({ utilizationRate: event.currentTarget.value })} data-testid="engineer-detail-conditions-input-utilizationRate" />
            </WithUnit>
          </Field>
          <Field as="div" label={t('engineers.intake.unitPriceMonthly')}>
            <WithUnit unit={t('engineers.intake.manYen')}>
              <Input type="number" inputMode="decimal" min={0} step={1} placeholder="65" value={yenToMan(draft.unitPrice)} onChange={(event) => update({ unitPrice: manToYen(event.currentTarget.value) })} data-testid="engineer-detail-conditions-input-unitPrice" />
            </WithUnit>
          </Field>
          {canUseResidence ? (
            <>
              <Field as="div" label={t('engineers.employmentType.label')}>
                <Select
                  value={draft.employmentType || 'PROPER'}
                  onChange={(event) => update({ employmentType: event.currentTarget.value })}
                  data-testid="engineer-detail-conditions-input-employmentType"
                >
                  <Options options={options.employmentType} />
                </Select>
              </Field>
              {options.affiliationKind.length === 0 ? null : (
                <Field as="div" label={t('engineers.affiliationKind.label')}>
                  <Select
                    value={draft.affiliationKind || 'OWN'}
                    onChange={(event) => update({ affiliationKind: event.currentTarget.value })}
                    data-testid="engineer-detail-conditions-input-affiliationKind"
                  >
                    <Options options={options.affiliationKind} />
                  </Select>
                </Field>
              )}
              {draft.employmentType === 'FREELANCE' ? (
                <Field as="div" label={t('engineers.desiredUnitPrice.label')} description={t('engineers.desiredUnitPrice.hint')}>
                  <WithUnit unit={t('engineers.intake.manYen')}>
                    <Input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={1}
                      value={yenToMan(draft.desiredUnitPrice)}
                      onChange={(event) => update({ desiredUnitPrice: manToYen(event.currentTarget.value) })}
                      data-testid="engineer-detail-conditions-input-desiredUnitPrice"
                    />
                  </WithUnit>
                </Field>
              ) : null}
              {draft.affiliationKind === 'BP' ? (
                <>
                  <Field as="div" label={t('engineers.affiliationLabel.label')}>
                    <Input
                      value={draft.affiliationLabel}
                      maxLength={100}
                      onChange={(event) => update({ affiliationLabel: event.currentTarget.value })}
                      data-testid="engineer-detail-conditions-input-affiliationLabel"
                    />
                  </Field>
                  <Field as="div" label={t('engineers.commercialTier.label')}>
                    <Select value={draft.commercialTier} onChange={(event) => update({ commercialTier: event.currentTarget.value })} data-testid="engineer-detail-conditions-input-commercialTier">
                      <Options options={options.commercialTier} unset={unsetText()} />
                    </Select>
                  </Field>
                </>
              ) : null}
            </>
          ) : (
            <Field as="div" label={t('engineers.ownership.label')}>
              <p className="m-0 flex flex-wrap items-center gap-2 py-2 text-body text-fg">
                {ownershipText}
                <span className="text-xs text-fg-muted">{t('engineers.detail.edit.readOnly')}</span>
              </p>
            </Field>
          )}
          <Field as="div" label={t('engineers.workStyle.label')}>
            <Select
              value={draft.remoteMode}
              onChange={(event) => update({ remoteMode: event.currentTarget.value, ...(event.currentTarget.value === 'PARTIAL_REMOTE' ? {} : { officeDaysPerWeek: '' }) })}
              data-testid="engineer-detail-conditions-input-remoteMode"
            >
              <Options options={options.remoteMode} unset={unsetText()} />
            </Select>
          </Field>
          {draft.remoteMode === 'PARTIAL_REMOTE' ? (
            <Field as="div" label={t('engineers.officeDays.label')}>
              <WithUnit unit={t('engineers.intake.perWeek')}>
                <Input type="number" inputMode="numeric" min={1} max={5} step={1} value={draft.officeDaysPerWeek} onChange={(event) => update({ officeDaysPerWeek: event.currentTarget.value })} data-testid="engineer-detail-conditions-input-officeDaysPerWeek" />
              </WithUnit>
            </Field>
          ) : null}
          <Field as="div" className="md:col-span-2" label={t('engineers.preferenceNote.label')}>
            <Textarea rows={2} value={draft.preferenceNote} placeholder={t('engineers.intake.placeholder.preference')} onChange={(event) => update({ preferenceNote: event.currentTarget.value })} data-testid="engineer-detail-conditions-input-preferenceNote" />
          </Field>
        </SectionForm>
      ) : (
        <InfoRows rows={[...engineerConditionRows(view, ownershipText), ...internal]} />
      )}
    </SectionCard>
  );
}

/** 社内だけの値（本人希望単価 / 所属企業 / 商流）。所属（自社 / BP）は所属区分の語に含まれる（「BPフリーランス」）。🔴 自社の人材をホストが見るときだけ。 */
function internalRows(view: EngineerDetailView & InternalFields, options: EngineerBasicOptions): readonly EngineerInfoRow[] {
  const rows: EngineerInfoRow[] = [];
  const unset = (key: string, label: string): EngineerInfoRow => ({ key, label, value: t('engineers.detail.unset'), unset: true });
  if (view.employmentType === 'FREELANCE') {
    const label = `${t('engineers.desiredUnitPrice.label')} ${t('engineers.intake.confirm.private')}`;
    rows.push(
      view.desiredUnitPrice == null
        ? unset('desiredUnitPrice', label)
        : { key: 'desiredUnitPrice', label, value: `${view.desiredUnitPrice.toLocaleString('ja-JP')} ${t('engineers.unitPrice.unit')}`, unset: false },
    );
  }
  if (view.affiliationKind === 'BP') {
    rows.push(view.affiliationLabel ? { key: 'affiliationLabel', label: t('engineers.affiliationLabel.label'), value: view.affiliationLabel, unset: false } : unset('affiliationLabel', t('engineers.affiliationLabel.label')));
    const tier = options.commercialTier.find((option) => option.value === String(view.commercialTier ?? ''));
    rows.push(tier ? { key: 'commercialTier', label: t('engineers.commercialTier.label'), value: tier.label, unset: false } : unset('commercialTier', t('engineers.commercialTier.label')));
  }
  return rows;
}

// ============================================================================
// 連絡先（編集できるロールだけ）
// ============================================================================

export function EngineerContactCard({ contact }: { readonly contact: EngineerContact }) {
  const { editing, draft, update, submit } = useSectionDraft('contact');
  const formId = 'engineer-detail-contact-form';
  return (
    <SectionCard
      title={t('engineers.section.contact')}
      note={t('engineers.intake.confirm.private')}
      section="contact"
      editing={editing}
      action={<EditActions unit="contact" formId={formId} testIdPrefix="engineer-detail-contact" />}
    >
      {editing ? (
        <SectionForm id={formId} onSubmit={submit} unit="contact">
          <Field as="div" label={t('engineers.contact.email.label')}>
            <Input type="email" value={draft.contactEmail} onChange={(event) => update({ contactEmail: event.currentTarget.value })} data-testid="engineer-detail-contact-input-email" />
          </Field>
          <Field as="div" label={t('engineers.contact.phone.label')}>
            <Input type="tel" value={draft.contactPhone} onChange={(event) => update({ contactPhone: event.currentTarget.value })} data-testid="engineer-detail-contact-input-phone" />
          </Field>
        </SectionForm>
      ) : (
        <InfoRows rows={engineerContactRows(contact)} />
      )}
      <p className="mt-3 mb-0 text-xs text-fg-muted">{t('engineers.contact.minimumNote')}</p>
    </SectionCard>
  );
}

// ============================================================================
// 経歴サマリ
// ============================================================================

/**
 * ✅ 2026-12-04（改訂 52）: 編集中は `S-007` と同じ AI 下書き（`CareerSummaryDraftPanel`。依頼 → 採用で欄に入る。
 *    保存するまで経歴サマリは変わらない）。🔴 `aiDraft` はホストの利用者 × 自社所属の人材のときだけ非 null。
 */
export function EngineerCareerSummaryCard({ aiDraft }: { readonly aiDraft: CareerSummaryDraftPanelView | null }) {
  const { view } = useDetail();
  const session = useEngineerEdit();
  const { editing, draft, update, submit } = useSectionDraft('summary');
  const formId = 'engineer-detail-summary-form';
  return (
    <SectionCard
      title={t('engineers.careerSummary.label')}
      section="career-summary"
      editing={editing}
      action={<EditActions unit="summary" formId={formId} testIdPrefix="engineer-detail-summary" />}
    >
      {editing ? (
        <form
          id={formId}
          method="post"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <EditError unit="summary" />
          {aiDraft === null ? null : (
            <CareerSummaryDraftPanel
              engineerId={view.id}
              initial={aiDraft}
              disabled={session.saving}
              onAdopted={(careerSummary) => update({ careerSummary })}
            />
          )}
          <Textarea
            rows={6}
            value={draft.careerSummary}
            placeholder={t('engineers.intake.placeholder.careerSummary')}
            onChange={(event) => update({ careerSummary: event.currentTarget.value })}
            aria-label={t('engineers.careerSummary.label')}
            data-testid="engineer-detail-basic-input-careerSummary"
          />
          <p className="m-0 mt-1 text-xs text-fg-muted">{t('engineers.careerSummary.hint')}</p>
        </form>
      ) : view.careerSummary ? (
        <ExpandableText
          text={view.careerSummary}
          moreLabel={t('engineers.detail.more')}
          lessLabel={t('engineers.detail.less')}
          data-testid="engineer-detail-basic-careerSummary"
        />
      ) : (
        <p className="m-0 text-body text-fg-muted">{t('engineers.detail.empty.careerSummary')}</p>
      )}
    </SectionCard>
  );
}
