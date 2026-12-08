'use client';

import Link from 'next/link';
import { t } from '@ses/i18n';
import { Icon, ICON_CONTROL_CLASSES } from '@ses/ui';
import { Tooltip } from '@ses/ui/client';

export function CompanyChatLink({ href }: { readonly href: string }) {
  const label = t('partners.directory.openCompanyChat');
  return (
    <Tooltip content={label}>
      <Link href={href} className={`${ICON_CONTROL_CLASSES} min-h-11 min-w-11`}
        aria-label={label} data-testid="partner-directory-company-chat">
        <Icon name="message-square" />
      </Link>
    </Tooltip>
  );
}
