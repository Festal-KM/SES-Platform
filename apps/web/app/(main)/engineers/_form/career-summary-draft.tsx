'use client';

// ✅ 2026-12-02（宮田の指示）: 経歴サマリの AI 下書き（`proposal-drafter`。`S-007` の経歴サマリ欄の直下）。
// 🔴 採用・破棄・再作成はすべて利用者の明示操作（`POST /api/engineers/{id}/career-summary-draft`）。
//    下書きは採用されるまで経歴サマリに入らない。採用の本文はサーバが DB の下書きから写す（画面から本文を送らない）。
// 🔴 ボタンを無効化せず、使えない理由は文で出す（UI_GUIDELINES の規約）。
import { useState } from 'react';
import { t, type MessageKey } from '@ses/i18n';
import { Alert, Button } from '@ses/ui';
import { formatDateTimeJst } from '../../../../lib/format/datetime';

export type CareerSummaryDraftPanelView = {
  readonly draft: string | null;
  readonly generatedAt: string | null;
  readonly outcome: string | null;
};

const OUTCOME_NOTICE: Readonly<Record<string, MessageKey>> = {
  SKIPPED_QUOTA: 'engineers.careerSummaryDraft.skippedQuota',
  SKIPPED_COST_LIMIT: 'engineers.careerSummaryDraft.skippedCostLimit',
  FAILED: 'engineers.careerSummaryDraft.failed',
  AUTO_APPLIED: 'engineers.careerSummaryDraft.autoApplied',
};

type Busy = 'none' | 'adopt' | 'discard' | 'request';

export function CareerSummaryDraftPanel({ engineerId, initial, disabled, onAdopted }: {
  readonly engineerId: string;
  readonly initial: CareerSummaryDraftPanelView;
  /** フォームの保存中（下書きの操作を受け付けない理由は文で出す）。 */
  readonly disabled: boolean;
  readonly onAdopted: (careerSummary: string) => void;
}) {
  const [view, setView] = useState(initial);
  const [busy, setBusy] = useState<Busy>('none');
  const [message, setMessage] = useState<{ readonly kind: 'status' | 'alert'; readonly key: MessageKey } | null>(null);

  async function send(operation: 'ADOPT' | 'DISCARD' | 'REQUEST'): Promise<void> {
    if (busy !== 'none' || disabled) return;
    setBusy(operation === 'ADOPT' ? 'adopt' : operation === 'DISCARD' ? 'discard' : 'request');
    setMessage(null);
    try {
      const body = operation === 'REQUEST' ? { operation } : { operation, generatedAt: view.generatedAt };
      const response = await fetch(`/api/engineers/${encodeURIComponent(engineerId)}/career-summary-draft`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (response.status === 409) { setMessage({ kind: 'alert', key: 'engineers.careerSummaryDraft.conflict' }); return; }
      if (!response.ok) throw new Error();
      const result = await response.json() as { status: string; careerSummary?: string };
      if (result.status === 'ADOPTED' && typeof result.careerSummary === 'string') {
        onAdopted(result.careerSummary);
        setView({ draft: null, generatedAt: view.generatedAt, outcome: 'ADOPTED' });
        setMessage({ kind: 'status', key: 'engineers.careerSummaryDraft.adopted' });
      } else if (result.status === 'DISCARDED') {
        setView({ draft: null, generatedAt: view.generatedAt, outcome: 'DISCARDED' });
        setMessage({ kind: 'status', key: 'engineers.careerSummaryDraft.discarded' });
      } else if (result.status === 'NO_INPUT') {
        setMessage({ kind: 'alert', key: 'engineers.careerSummaryDraft.noInput' });
      } else {
        setMessage({ kind: 'status', key: 'engineers.careerSummaryDraft.requested' });
      }
    } catch {
      setMessage({ kind: 'alert', key: 'engineers.careerSummaryDraft.error' });
    } finally {
      setBusy('none');
    }
  }

  const outcomeNotice = view.draft === null && view.outcome !== null ? OUTCOME_NOTICE[view.outcome] : undefined;

  return (
    <section className="mb-4 flex flex-col gap-2" aria-label={t('engineers.careerSummaryDraft.title')} data-testid="engineer-career-summary-draft-panel">
      {view.draft !== null ? (
        <Alert variant="neutral" data-testid="engineer-career-summary-draft">
          <p className="m-0 text-cell font-semibold">
            {t('engineers.careerSummaryDraft.title')}
            {view.generatedAt !== null ? <span className="ml-2 font-normal text-fg-muted">{formatDateTimeJst(view.generatedAt)}</span> : null}
          </p>
          <p className="m-0 text-cell text-fg-muted" data-testid="engineer-career-summary-draft-notice">{t('engineers.careerSummaryDraft.notice')}</p>
          <p className="m-0 whitespace-pre-wrap text-body" data-testid="engineer-career-summary-draft-text">{view.draft}</p>
          <p className="m-0 text-cell text-fg-muted">{t('engineers.careerSummaryDraft.unsavedNote')}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={() => void send('ADOPT')} aria-busy={busy === 'adopt'} data-testid="engineer-career-summary-draft-adopt">
              {t('engineers.careerSummaryDraft.adopt')}
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => void send('DISCARD')} aria-busy={busy === 'discard'} data-testid="engineer-career-summary-draft-discard">
              {t('engineers.careerSummaryDraft.discard')}
            </Button>
          </div>
        </Alert>
      ) : null}
      {outcomeNotice !== undefined ? (
        <p className="m-0 text-cell text-fg-muted" role="status" data-testid="engineer-career-summary-draft-outcome">{t(outcomeNotice)}</p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="secondary" onClick={() => void send('REQUEST')} aria-busy={busy === 'request'} data-testid="engineer-career-summary-draft-request">
          {t('engineers.careerSummaryDraft.request')}
        </Button>
        <span className="text-cell text-fg-muted">{t('engineers.careerSummaryDraft.requestHint')}</span>
      </div>
      {message !== null ? (
        <p className={message.kind === 'alert' ? 'm-0 text-cell text-danger' : 'm-0 text-cell text-fg-muted'} role={message.kind} data-testid="engineer-career-summary-draft-message">
          {t(message.key)}
        </p>
      ) : null}
    </section>
  );
}
