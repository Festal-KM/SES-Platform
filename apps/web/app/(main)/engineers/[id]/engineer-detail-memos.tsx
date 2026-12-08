'use client';
// apps/web/app/(main)/engineers/[id]/engineer-detail-memos.tsx
// ✅ 2026-12-04（docs/04 §S-006 改訂 51）: 右カラムのメモ。編集単位「メモ」。
// 公開メモ（社外に伝えてよい）と内部メモ（※非公開）を分けたまま、カード右上の「編集」でその場で直す。
// 🔴 保存は #16 の `publicMemo` / `internalMemo` だけ（変わった方だけを送る）。
import { useEffect, useState } from 'react';
import { t } from '@ses/i18n';
import { Field, Textarea } from '@ses/ui';
import { ExpandableText } from '../../../_components/expandable-text';
import { EditActions, EditError, useEngineerEdit, useReportDirty } from './engineer-detail-edit';
import { SectionCard } from './section-card';

const FORM_ID = 'engineer-detail-memos-form';

export function EngineerMemosCard({
  publicMemo,
  internalMemo,
}: {
  readonly publicMemo: string | null;
  readonly internalMemo: string | null;
}) {
  const session = useEngineerEdit();
  const editing = session.active === 'memos';
  const [draftPublic, setDraftPublic] = useState(publicMemo ?? '');
  const [draftInternal, setDraftInternal] = useState(internalMemo ?? '');
  useEffect(() => {
    if (!editing) return;
    setDraftPublic(publicMemo ?? '');
    setDraftInternal(internalMemo ?? '');
  }, [editing, publicMemo, internalMemo]);
  const publicChanged = draftPublic.trim() !== (publicMemo ?? '').trim();
  const internalChanged = draftInternal.trim() !== (internalMemo ?? '').trim();
  useReportDirty('memos', editing && (publicChanged || internalChanged));

  const hasMemo = Boolean(publicMemo) || Boolean(internalMemo);
  const privateMark = t('engineers.intake.confirm.private');

  return (
    <SectionCard
      title={t('engineers.detail.card.memos')}
      section="memos"
      editing={editing}
      action={<EditActions unit="memos" formId={FORM_ID} testIdPrefix="engineer-detail-memos" />}
    >
      {editing ? (
        <form
          id={FORM_ID}
          method="post"
          noValidate
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const patch: Record<string, string | null> = {};
            if (publicChanged) patch.publicMemo = draftPublic.trim() === '' ? null : draftPublic.trim();
            if (internalChanged) patch.internalMemo = draftInternal.trim() === '' ? null : draftInternal.trim();
            void session.save(patch);
          }}
        >
          <EditError unit="memos" />
          <Field label={t('engineers.publicMemo.label')} description={t('engineers.publicMemo.hint')}>
            <Textarea rows={4} value={draftPublic} onChange={(event) => setDraftPublic(event.currentTarget.value)} data-testid="engineer-detail-memos-input-publicMemo" />
          </Field>
          <Field
            label={
              <>
                {t('engineers.internalMemo.label')}
                <span className="ml-2 text-warning">{privateMark}</span>
              </>
            }
            description={t('engineers.internalMemo.hint')}
          >
            <Textarea rows={4} value={draftInternal} onChange={(event) => setDraftInternal(event.currentTarget.value)} data-testid="engineer-detail-memos-input-internalMemo" />
          </Field>
        </form>
      ) : hasMemo ? (
        <div className="flex flex-col gap-3">
          <MemoBlock label={t('engineers.publicMemo.label')} text={publicMemo} field="publicMemo" />
          <MemoBlock label={t('engineers.internalMemo.label')} privateMark={privateMark} text={internalMemo} field="internalMemo" />
        </div>
      ) : (
        <p className="m-0 text-body text-fg-muted">{t('engineers.detail.empty.memos')}</p>
      )}
    </SectionCard>
  );
}

function MemoBlock({
  label,
  privateMark,
  text,
  field,
}: {
  readonly label: string;
  readonly privateMark?: string;
  readonly text: string | null;
  readonly field: 'publicMemo' | 'internalMemo';
}) {
  if (!text) return null;
  return (
    <div>
      <p className="m-0 text-cell font-medium text-fg-muted">
        {label}
        {privateMark === undefined ? null : <span className="ml-2 text-warning">{privateMark}</span>}
      </p>
      <ExpandableText
        className="mt-1"
        text={text}
        collapsedLines={6}
        moreLabel={t('engineers.detail.more')}
        lessLabel={t('engineers.detail.less')}
        data-testid={`engineer-detail-basic-${field}`}
      />
    </div>
  );
}
