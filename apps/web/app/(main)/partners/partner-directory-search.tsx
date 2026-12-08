'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { t } from '@ses/i18n';
import { Icon, IconButton, Input } from '@ses/ui';
import { partnerDirectoryHref } from '../../../lib/partner-companies/directory-hrefs';

export function PartnerDirectorySearch({ initialQuery, limit }: { readonly initialQuery: string; readonly limit: number }) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const lastRequested = useRef(initialQuery);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const query = value.trim();
    if (query === lastRequested.current) return;

    const timer = window.setTimeout(() => {
      lastRequested.current = query;
      router.replace(partnerDirectoryHref(query, 1, limit), { scroll: false });
    }, query ? 200 : 0);
    return () => window.clearTimeout(timer);
  }, [limit, router, value]);

  return (
    <div role="search" className="relative w-64">
      <Input ref={input} name="q" value={value} onChange={(event) => setValue(event.target.value)}
        maxLength={100} className="min-h-11 w-full pe-12" aria-label={t('partners.directory.search')}
        placeholder={t('partners.directory.search')} />
      {value && (
        <IconButton type="button" icon={<Icon name="x" />} variant="ghost"
          className="absolute end-0 top-0 min-h-11 min-w-11" aria-label={t('partners.directory.clear')}
          onClick={() => {
            setValue('');
            input.current?.focus();
          }} />
      )}
    </div>
  );
}
