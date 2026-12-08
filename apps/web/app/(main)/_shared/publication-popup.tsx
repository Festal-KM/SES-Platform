'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { t } from '@ses/i18n';
import { Button, Checkbox } from '@ses/ui';
import { Dialog } from '@ses/ui/client';
import type { ProjectVisibilityPublishView, readProjectVisibilityProgress } from '../../../lib/projects/visibility';

type PublishProgress = Awaited<ReturnType<typeof readProjectVisibilityProgress>>;

async function waitForPublication(endpoint: string, requested: readonly string[]) {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    const response = await fetch(endpoint, { cache: 'no-store', signal: AbortSignal.timeout(Math.max(0, deadline - Date.now())) });
    if (!response.ok) return 'pending';
    const progress = await response.json() as PublishProgress;
    if (!progress.pending) {
      return requested.every((id) => progress.publishedPartnerCompanyIds.includes(id)) ? 'published' : 'notPublished';
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 1_500));
  }
  return 'pending';
}

export function PublicationPopup({ resource, id, choices, canRevoke = false }: {
  readonly resource: 'projects' | 'engineers';
  readonly id: string;
  readonly choices: readonly { partnerCompanyId: string; name: string; published: boolean }[];
  readonly canRevoke?: boolean;
}) {
  const router = useRouter();
  const isEngineer = resource === 'engineers';
  const endpoint = `/api/${resource}/${id}/${isEngineer ? 'publication' : 'visibility'}`;
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function publish(mode: 'all-open' | 'selected-open' | 'revoke') {
    if (saving) return;
    setNotice('');
    setError('');
    if (mode !== 'revoke' && (choices.length === 0 || (mode === 'selected-open' && selected.length === 0))) {
      setError(t(choices.length === 0
        ? 'projects.visibilitySettings.select.empty.title' : 'projects.visibilitySettings.popup.noSelection'));
      return;
    }

    const removesRecipient = mode === 'revoke' || (mode === 'selected-open' &&
      choices.some(({ partnerCompanyId, published }) => published && !selected.includes(partnerCompanyId)));
    if (removesRecipient && !window.confirm(t(isEngineer
      ? 'engineers.publication.revokeConfirm' : 'projects.visibilitySettings.revoke.confirm.lead'))) return;

    setSaving(true);
    try {
      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          publishMode: mode,
          partnerCompanyIds: mode === 'selected-open' ? selected : [],
        }),
      });
      if (!response.ok) throw new Error();
      if (isEngineer) {
        setNotice(t(mode === 'revoke' ? 'engineers.publication.revoked' : 'engineers.publication.published'));
        setOpen(false);
        router.refresh();
        return;
      }
      const result = await response.json() as ProjectVisibilityPublishView;
      if (result.verdict === 'NO_PUBLISH_REQUESTED') {
        setNotice(t('projects.visibilitySettings.result.noPublish'));
      } else {
        let outcome: Awaited<ReturnType<typeof waitForPublication>> = 'pending';
        try {
          if (result.requestedPartnerCompanyIds?.length) {
            outcome = await waitForPublication(endpoint, result.requestedPartnerCompanyIds);
          }
        } catch {
          // 受付後の通信切断で、公開の失敗や成功を決めつけない。
        }
        if (outcome === 'notPublished') {
          setError(t('projects.visibilitySettings.popup.notPublished'));
          router.refresh();
          return;
        }
        setNotice(t(outcome === 'published'
          ? 'projects.visibilitySettings.popup.published' : 'projects.visibilitySettings.popup.pending'));
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError(t('projects.visibilitySettings.error.save'));
    } finally {
      setSaving(false);
    }
  }

  const loadingLabel = t('projects.visibilitySettings.popup.publishing');

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="primary" className="min-h-11"
          loading={saving && !open} loadingLabel={loadingLabel}
          onClick={() => void publish('all-open')} data-testid={isEngineer ? 'engineer-publication-all' : 'project-visibility-publish-all'}>
          {t('projects.visibilitySettings.popup.all')}
        </Button>
        <Button type="button" variant="secondary" className="min-h-11"
          onClick={() => {
            if (saving) return;
            setSelected(choices.filter(({ published }) => published).map(({ partnerCompanyId }) => partnerCompanyId));
            setError('');
            setOpen(true);
          }} data-testid={isEngineer ? 'engineer-publication-partial' : 'project-detail-visibility-settings'}>
          {t('projects.visibilitySettings.popup.partial')}
        </Button>
        {canRevoke && <Button type="button" variant="secondary" className="min-h-11"
          onClick={() => void publish('revoke')} data-testid="engineer-publication-revoke">
          {t('engineers.publication.revoke')}
        </Button>}
      </div>
      {!open && (error || notice) && <p role={error ? 'alert' : 'status'} className="text-cell text-fg-muted">{error || notice}</p>}
      <Dialog open={open} onOpenChange={(next) => { if (!saving) setOpen(next); }}
        title={t('projects.visibilitySettings.popup.partial')} body={t('projects.visibilitySettings.popup.description')}
        cancelLabel={t('projects.visibilitySettings.revoke.confirm.cancel')}
        field={<div className="flex flex-col gap-2">
          <div className="max-h-80 overflow-y-auto" data-testid={isEngineer ? 'engineer-publication-partner-list' : 'project-visibility-partner-list'}>
            {choices.map(({ partnerCompanyId, name }) => (
              <label key={partnerCompanyId} className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-border px-3 py-2 text-body">
                <Checkbox checked={selected.includes(partnerCompanyId)}
                  onChange={(event) => {
                    if (saving) return;
                    const checked = event.currentTarget.checked;
                    setSelected((current) => checked ? [...current, partnerCompanyId] : current.filter((id) => id !== partnerCompanyId));
                  }} data-testid={isEngineer ? `engineer-publication-partner-${partnerCompanyId}` : `project-visibility-partner-${partnerCompanyId}`} />
                <span className="wrap-anywhere">{name}</span>
              </label>
            ))}
            {choices.length === 0 && <p className="text-cell text-fg-muted">{t('projects.visibilitySettings.select.empty.title')}</p>}
          </div>
          {error && <p role="alert" className="text-cell text-danger">{error}</p>}
        </div>}
        confirm={<Button type="button" loading={saving} loadingLabel={loadingLabel} onClick={() => void publish('selected-open')}>
          {t('projects.visibilitySettings.popup.all')}
        </Button>} />
    </>
  );
}
