'use client';

import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { t } from '@ses/i18n';
import { Card } from '@ses/ui';
import { TooltipIconButton } from '@ses/ui/client';
import styles from './partner-directory.module.css';

export function PartnerDirectoryRows({ children }: { readonly children: ReactNode }) {
  const router = useRouter();

  return (
    <Card className={`overflow-hidden ${styles.rows}`} onClick={(event) => {
      if (!(event.target instanceof Element) || event.target.closest('a, button')) return;
      if (window.getSelection()?.toString()) return;
      const href = event.target.closest('td')?.closest('tr')?.querySelector('a')?.getAttribute('href');
      if (href) router.push(href);
    }}>
      {children}
    </Card>
  );
}

export function PartnerDirectoryCopy({ value, label }: { readonly value: string; readonly label: string }) {
  const [result, setResult] = useState<{ value: string; copied: boolean } | null>(null);
  const current = result?.value === value ? result : null;
  const text = t('partners.directory.copy').replace('{field}', label);

  return (
    <>
      <TooltipIconButton className={`${styles.copy} -my-3 min-h-11 min-w-11 shrink-0`} variant="ghost"
        iconName={current?.copied ? 'check' : 'copy'} label={text}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setResult({ value, copied: true });
          } catch {
            setResult({ value, copied: false });
          }
        }} />
      {current && <span role={current.copied ? 'status' : 'alert'} className="sr-only">
        {t(current.copied ? 'projects.list.panel.copy.copied' : 'projects.list.panel.copy.failed')}
      </span>}
    </>
  );
}
