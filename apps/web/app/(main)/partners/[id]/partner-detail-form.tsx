'use client';

import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from 'react';
import { t } from '@ses/i18n';
import { Button } from '@ses/ui';
import type { savePartnerDirectoryPreferences } from './actions';

export function PartnerDetailForm({ saveAction, section, children }: {
  readonly saveAction: (state: null | 'saved' | 'invalid', form: FormData) => ReturnType<typeof savePartnerDirectoryPreferences>;
  readonly section: 'basic' | 'publication' | 'nda' | 'master';
  readonly children: ReactNode;
}) {
  const [result, action, pending] = useActionState(saveAction, null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [scheduled, setScheduled] = useState(false);
  const autoSave = section !== 'basic';

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  function save(form: HTMLFormElement) {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    setScheduled(false);
    const data = new FormData(form);
    startTransition(() => action(data));
  }

  return (
    <form action={action} className="flex flex-col gap-3"
      onChange={autoSave ? (event) => {
        const form = event.currentTarget;
        if (event.target instanceof HTMLSelectElement) {
          save(form);
          return;
        }
        if (timer.current !== null) clearTimeout(timer.current);
        setScheduled(true);
        timer.current = setTimeout(() => save(form), 600);
      } : undefined}
      onBlur={autoSave ? (event) => {
        if (timer.current !== null) save(event.currentTarget);
      } : undefined}
      onSubmit={(event) => {
        event.preventDefault();
        if (!pending || autoSave) save(event.currentTarget);
      }}>
      <input type="hidden" name="section" value={section} />
      {children}
      <div className="flex flex-wrap items-center gap-3">
        {!autoSave && <Button type="submit" loading={pending} className="min-h-11">{t('partners.directory.save')}</Button>}
        {autoSave && (pending || scheduled) && (
          <p role="status" className="text-cell text-fg-muted">{t('partners.directory.autoSaving')}</p>
        )}
        {!pending && !scheduled && result === 'invalid' && (
          <p role="alert" className="text-cell text-danger">{t('partners.directory.invalid')}</p>
        )}
        {!pending && !scheduled && result === 'saved' && (
          <p role="status" className="text-cell text-success">{t('partners.directory.saved')}</p>
        )}
      </div>
    </form>
  );
}
