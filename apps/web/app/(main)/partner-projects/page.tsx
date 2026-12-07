import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { t } from '@ses/i18n';
import { EmptyState } from '@ses/ui';
import { resolveTenantCtxOutcome } from '../../../lib/auth/session';
import { HOME_PATH } from '../../../lib/home/hrefs';
import { PARTNER_PROJECTS_TRAIL } from '../../../lib/shell/page-trail';
import { PageHeading } from '../_shell/page-heading';
import { PartnerListPreview } from '../_shell/partner-list-preview';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: t('partners.projects.title') };

export default async function PartnerProjectsPage() {
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status === 'UNAUTHENTICATED') redirect('/signin');
  if (outcome.status === 'TWO_FACTOR_REQUIRED') redirect('/signin?step=2fa');
  if (outcome.ctx.partnerCompanyId !== null) redirect(HOME_PATH);

  return (
    <PartnerListPreview
      heading={<PageHeading trail={PARTNER_PROJECTS_TRAIL} title={t('partners.projects.title')} />}
      title={t('partners.projects.title')}
      testIdPrefix="partner-projects-"
      empty={
        <EmptyState
          description={t('partners.list.preparing')}
          testIdPrefix="partner-projects-preparing-"
        />
      }
      columns={[
        t('projects.list.column.name'),
        t('projects.list.column.status'),
        t('projects.list.column.mustRequirements'),
        t('projects.list.column.startDate'),
        t('projects.list.column.location'),
      ]}
    />
  );
}
