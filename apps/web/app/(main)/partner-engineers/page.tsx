import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { t } from '@ses/i18n';
import { EmptyState } from '@ses/ui';
import { resolveTenantCtxOutcome } from '../../../lib/auth/session';
import { HOME_PATH } from '../../../lib/home/hrefs';
import { PARTNER_ENGINEERS_TRAIL } from '../../../lib/shell/page-trail';
import { PageHeading } from '../_shell/page-heading';
import { PartnerListPreview } from '../_shell/partner-list-preview';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: t('partners.engineers.title') };

export default async function PartnerEngineersPage() {
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status === 'UNAUTHENTICATED') redirect('/signin');
  if (outcome.status === 'TWO_FACTOR_REQUIRED') redirect('/signin?step=2fa');
  if (outcome.ctx.partnerCompanyId !== null) redirect(HOME_PATH);

  return (
    <PartnerListPreview
      heading={<PageHeading trail={PARTNER_ENGINEERS_TRAIL} title={t('partners.engineers.title')} />}
      title={t('partners.engineers.title')}
      testIdPrefix="partner-engineers-"
      empty={
        <EmptyState
          description={t('partners.list.preparing')}
          testIdPrefix="partner-engineers-preparing-"
        />
      }
      columns={[
        t('engineers.skills.column.skill'),
        t('engineers.skills.column.years'),
        t('projects.list.column.unitPrice'),
        t('engineers.copy.availableFrom'),
        t('partners.engineers.column.workLocation'),
      ]}
    />
  );
}
