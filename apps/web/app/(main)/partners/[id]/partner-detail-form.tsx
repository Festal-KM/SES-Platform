'use client';

import { startTransition, useActionState, type ReactNode } from 'react';
import { t } from '@ses/i18n';
import { Button } from '@ses/ui';
import { savePartnerDirectoryPreferences } from './actions';

export function PartnerDetailForm({ id, section, children }: {
  readonly id: string;
  readonly section: 'basic' | 'publication' | 'nda' | 'master';
  readonly children: ReactNode;
}) {
  const [result, action, pending] = useActionState(savePartnerDirectoryPreferences.bind(null, id), null);

  return (
    <form action={action} className="flex flex-col gap-3" onSubmit={(event) => {
      event.preventDefault();
      if (pending) return;
      const form = new FormData(event.currentTarget);
      startTransition(() => action(form));
    }}>
      <input type="hidden" name="section" value={section} />
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={pending} className="min-h-11">{t('partners.directory.save')}</Button>
        {result === 'invalid' && <p role="alert" className="text-cell text-danger">{t('partners.directory.invalid')}</p>}
        {result === 'saved' && <p role="status" className="text-cell text-success">{t('partners.directory.saved')}</p>}
      </div>
    </form>
  );
}
