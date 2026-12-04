'use client';
// apps/web/app/(main)/engineers/[id]/engineer-detail-careers.tsx
// ✅ 2026-12-04（docs/04 §S-006 改訂 51）: 経歴タブ。編集単位「経歴」。
//
// - 見出しの右に「経歴を追加」、各行に「編集」「削除」（文字の操作。鉛筆アイコンを並べない）。
// - 追加・編集は右側の `FormDrawer`（520px。下部に保存・キャンセル固定）。削除は確認ダイアログ。
// 🔴 保存は #16 の置き換え（`careers` = 保存後のすべて）。既存行は `id` を付けて送るので、編集・削除が
//    監査の上でも「編集」「削除」として区別される（`schemas.ts` の注記）。並びはサーバが決める（ここでソートしない）。
// 🔴 入力の検証は `S-007` と同じ関数（`validateCareers`）。
import { useEffect, useMemo, useState } from 'react';
import { t } from '@ses/i18n';
import { Badge, Button, CARD_ACTION_LINK_CLASSES, Checkbox, Field, Input, Textarea } from '@ses/ui';
import { Dialog, FormDrawer } from '@ses/ui/client';
import { engineerCareerTimeline, type EngineerCareerTimelineItem } from '../../../../lib/engineers/detail-profile';
import type { CareerRowView } from '../../../../lib/engineers/careers';
import { toEngineerFormCareer, type EngineerFormCareer } from '../_form/career-values';
import { validateCareers, type CareerRowErrors, type EngineerFormMessages } from '../_form/engineer-form';
import { useEngineerEdit, useReportDirty } from './engineer-detail-edit';
import { careersAfterDelete, careersAfterSave } from '../../../../lib/engineers/detail-edit-payload';
import { SectionCard } from './section-card';

/** `validateCareers` が使う文言だけ（サーバの `engineerFormMessages` から渡す）。 */
export type CareerValidationMessages = Pick<
  EngineerFormMessages,
  'careerErrorPeriodFrom' | 'careerErrorPeriodTo' | 'careerErrorPeriodOrder' | 'careerErrorRole' | 'careerErrorDescription'
>;

const EMPTY: EngineerFormCareer = {
  key: 'new',
  id: null,
  periodFrom: '',
  periodTo: '',
  ongoing: false,
  role: '',
  description: '',
  technologies: '',
  removed: false,
};


export function EngineerCareersTab({
  careers,
  currentMonth,
  validationMessages,
  canEditLink,
}: {
  readonly careers: readonly CareerRowView[];
  readonly currentMonth: string;
  readonly validationMessages: CareerValidationMessages;
  /** 閲覧専用のときの空表示（編集できるロールにだけ「経歴を追加」を出す）。 */
  readonly canEditLink: boolean;
}) {
  const session = useEngineerEdit();
  const timeline = engineerCareerTimeline(careers, currentMonth);
  const stored = useMemo(() => careers.map(toEngineerFormCareer), [careers]);
  const [draft, setDraft] = useState<EngineerFormCareer | null>(null);
  const [errors, setErrors] = useState<CareerRowErrors>({});
  const [deleting, setDeleting] = useState<EngineerCareerTimelineItem | null>(null);
  // 開きたい行（別の単位を閉じる確認の後でも開けるように、単位が「経歴」に切り替わってから下書きにする）。
  const [requested, setRequested] = useState<EngineerFormCareer | null>(null);
  // 削除の失敗・他の単位の編集中（ドロワーを開いていないときに経歴カードへ出す）。
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (session.active === 'careers' && requested !== null) {
      setDraft(requested);
      setErrors({});
      setRequested(null);
    } else if (session.active !== 'careers' && draft !== null) {
      setDraft(null);
    }
  }, [session.active, requested, draft]);
  const editing = session.active === 'careers' && draft !== null;
  const original = draft?.id == null ? EMPTY : (stored.find((row) => row.id === draft.id) ?? EMPTY);
  const dirty =
    editing &&
    (['periodFrom', 'periodTo', 'ongoing', 'role', 'description', 'technologies'] as const).some((key) => draft[key] !== original[key]);
  useReportDirty('careers', dirty);

  function open(row: EngineerFormCareer): void {
    setNotice('');
    setRequested(row);
    session.begin('careers');
  }

  function close(): void {
    setDraft(null);
    setRequested(null);
    setErrors({});
    session.end();
  }

  async function submit(): Promise<void> {
    if (draft === null) return;
    const found = validateCareers([draft], validationMessages as EngineerFormMessages)[draft.key];
    if (found !== undefined) {
      setErrors(found);
      return;
    }
    const ok = await session.save({ careers: careersAfterSave(stored, draft) });
    if (ok) setDraft(null);
  }

  async function remove(item: EngineerCareerTimelineItem): Promise<void> {
    if (session.active !== null) {
      setNotice(t('engineers.detail.edit.busy'));
      setDeleting(null);
      return;
    }
    const ok = await session.save({ careers: careersAfterDelete(stored, item.id) });
    setDeleting(null);
    if (!ok) {
      session.setError('');
      setNotice(t('engineers.detail.careers.deleteFailed'));
    }
  }

  const update = (patch: Partial<EngineerFormCareer>): void => setDraft((current) => (current === null ? current : { ...current, ...patch }));

  return (
    <>
      <SectionCard
        title={t('engineers.detail.section.careers')}
        note={t('engineers.detail.card.careersNote')}
        section="careers-all"
        lead="offset"
        action={
          session.canEdit ? (
            <Button type="button" variant="secondary" size="sm" onClick={() => open({ ...EMPTY, key: `new-${Date.now()}` })} data-testid="engineer-detail-career-add">
              {t('engineers.detail.careers.add')}
            </Button>
          ) : null
        }
      >
        {notice === '' || editing ? null : (
          <p role="alert" className="m-0 mb-3 text-cell text-danger" data-testid="engineer-detail-career-notice">
            {notice}
          </p>
        )}
        {timeline.length === 0 ? (
          <div data-testid="engineer-detail-career-empty">
            <p className="m-0 text-body text-fg-muted">{t('engineers.careers.empty')}</p>
            {canEditLink && session.canEdit ? (
              <p className="mt-2 mb-0 text-body">
                <button
                  type="button"
                  className={CARD_ACTION_LINK_CLASSES}
                  onClick={() => open({ ...EMPTY, key: `new-${Date.now()}` })}
                  data-testid="engineer-detail-career-edit-link"
                >
                  {t('engineers.detail.careers.add')}
                </button>
              </p>
            ) : null}
          </div>
        ) : (
          <>
            <p className="mt-0 mb-2 text-xs text-fg-muted" data-testid="engineer-detail-career-order-note">
              {t('engineers.careers.detailOrderNote')}
            </p>
            <ol className="m-0 list-none p-0" data-testid="engineer-detail-career-table">
              {timeline.map((item) => (
                <li
                  key={item.id}
                  className="grid grid-cols-1 gap-2 border-b border-border-row py-3 first:pt-0 last:border-b-0 last:pb-0 sm:grid-cols-4 sm:gap-4"
                  data-testid={`engineer-detail-career-row-${item.id}`}
                >
                  <div className="flex gap-2 sm:flex-col sm:gap-0">
                    <p className="m-0 text-body font-semibold text-fg tabular-nums">{item.period}</p>
                    {item.duration === null ? null : <p className="m-0 text-cell text-fg-muted">（{item.duration}）</p>}
                  </div>
                  <div className="min-w-0 sm:col-span-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="m-0 break-words text-body font-semibold text-fg">{item.role}</p>
                      <span className="text-micro text-fg-muted">{item.source}</span>
                      {session.canEdit ? (
                        <span className="ml-auto flex items-center gap-3">
                          <button
                            type="button"
                            className={CARD_ACTION_LINK_CLASSES}
                            onClick={() => {
                              const row = stored.find((candidate) => candidate.id === item.id);
                              if (row !== undefined) open(row);
                            }}
                            data-testid={`engineer-detail-career-edit-${item.id}`}
                          >
                            {t('engineers.detail.careers.edit')}
                          </button>
                          <button
                            type="button"
                            className={CARD_ACTION_LINK_CLASSES}
                            onClick={() => setDeleting(item)}
                            data-testid={`engineer-detail-career-delete-${item.id}`}
                          >
                            {t('engineers.detail.careers.delete')}
                          </button>
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 mb-0 whitespace-pre-wrap break-words text-body leading-relaxed text-fg">{item.description}</p>
                    {item.technologies.length === 0 ? null : (
                      <ul className="mt-2 mb-0 flex list-none flex-wrap gap-1.5 p-0">
                        {item.technologies.map((tech) => (
                          <li key={tech}>
                            <Badge variant="neutral">{tech}</Badge>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </SectionCard>

      <FormDrawer
        open={editing}
        onOpenChange={(next) => {
          if (!next) close();
        }}
        title={t(draft?.id == null ? 'engineers.detail.careers.drawerAdd' : 'engineers.detail.careers.drawerEdit')}
        onSubmit={() => void submit()}
        saveLabel={session.saving ? t('engineers.detail.edit.saving') : t('engineers.detail.edit.save')}
        cancelLabel={t('engineers.detail.edit.cancel')}
        saving={session.saving}
        error={session.error}
        data-testid="engineer-detail-career-drawer"
      >
        {draft === null ? null : (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('engineers.careers.periodFrom.label')} error={errors.periodFrom}>
                <Input
                  type="month"
                  value={draft.periodFrom}
                  onChange={(event) => update({ periodFrom: event.currentTarget.value })}
                  aria-invalid={errors.periodFrom !== undefined}
                  data-testid="engineer-detail-career-input-periodFrom"
                />
              </Field>
              <Field label={t('engineers.careers.periodTo.label')} error={errors.periodTo}>
                <Input
                  type="month"
                  value={draft.ongoing ? '' : draft.periodTo}
                  disabled={draft.ongoing}
                  onChange={(event) => update({ periodTo: event.currentTarget.value })}
                  aria-invalid={errors.periodTo !== undefined}
                  data-testid="engineer-detail-career-input-periodTo"
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-body text-fg">
              <Checkbox
                checked={draft.ongoing}
                onChange={(event) => update({ ongoing: event.currentTarget.checked })}
                data-testid="engineer-detail-career-input-ongoing"
              />
              {t('engineers.careers.ongoing.toggle')}
            </label>
            <Field label={t('engineers.careers.column.role')} error={errors.role}>
              <Input
                value={draft.role}
                onChange={(event) => update({ role: event.currentTarget.value })}
                aria-invalid={errors.role !== undefined}
                data-testid="engineer-detail-career-input-role"
              />
            </Field>
            <Field label={t('engineers.careers.column.description')} error={errors.description}>
              <Textarea
                rows={8}
                value={draft.description}
                onChange={(event) => update({ description: event.currentTarget.value })}
                aria-invalid={errors.description !== undefined}
                data-testid="engineer-detail-career-input-description"
              />
            </Field>
            <Field label={t('engineers.careers.column.technologies')} description={t('engineers.detail.careers.technologiesHint')}>
              <Input
                value={draft.technologies}
                onChange={(event) => update({ technologies: event.currentTarget.value })}
                data-testid="engineer-detail-career-input-technologies"
              />
            </Field>
          </div>
        )}
      </FormDrawer>

      <Dialog
        open={deleting !== null}
        onOpenChange={(next) => {
          if (!next) setDeleting(null);
        }}
        title={t('engineers.detail.careers.deleteTitle')}
        body={
          deleting === null
            ? ''
            : t('engineers.detail.careers.deleteBody').replace('{period}', deleting.period).replace('{role}', deleting.role)
        }
        cancelLabel={t('engineers.detail.edit.cancel')}
        data-testid="engineer-detail-career-delete-dialog"
        confirm={
          <Button
            variant="primary"
            disabled={session.saving}
            aria-busy={session.saving}
            onClick={() => {
              if (deleting !== null) void remove(deleting);
            }}
            data-testid="engineer-detail-career-delete-confirm"
          >
            {t('engineers.detail.careers.deleteConfirm')}
          </Button>
        }
      />
    </>
  );
}
