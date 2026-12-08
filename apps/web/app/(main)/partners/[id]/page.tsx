import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { t } from '@ses/i18n';
import { DataTable, EmptyState, PageBody } from '@ses/ui';
import { resolveTenantCtxOutcome } from '../../../../lib/auth/session';
import { HOME_PATH } from '../../../../lib/home/hrefs';
import { canManagePartnerDirectory, readPartnerDirectoryEntry } from '../../../../lib/partner-companies/directory';
import { partnerCompanyParamsSchema } from '../../../../lib/partner-companies/schemas';
import { PARTNER_DETAIL_TRAIL } from '../../../../lib/shell/page-trail';
import { TENANT_ROLE_MESSAGE_KEYS } from '../../../../lib/tenants/labels';
import { PageHeading } from '../../_shell/page-heading';

import { PartnerCompanyBasics, PartnerCompanyStatuses } from './partner-company-details';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: t('partners.directory.detail') };

export default async function PartnerDetailPage({ params }: {
  readonly params: Promise<{ readonly id: string }>;
}) {
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status === 'UNAUTHENTICATED') redirect('/signin');
  if (outcome.status === 'TWO_FACTOR_REQUIRED') redirect('/signin?step=2fa');
  if (outcome.ctx.partnerCompanyId !== null) redirect(HOME_PATH);

  const parsed = partnerCompanyParamsSchema.safeParse(await params);
  if (!parsed.success) notFound();
  const entry = await readPartnerDirectoryEntry(outcome.ctx, parsed.data.id);
  if (entry === null) notFound();

  const { company, members } = entry;
  const none = t('partnerCompanies.value.none');
  const canManageBasics = canManagePartnerDirectory(outcome.ctx, 'basic');
  const canManageStatuses = canManagePartnerDirectory(outcome.ctx, 'status');

  return (
    <main className="py-6">
      <PageBody widthClass="full">
        <PageHeading trail={PARTNER_DETAIL_TRAIL} title={company.name} />
        <div className="flex flex-col gap-4">
          <PartnerCompanyBasics company={company} canManage={canManageBasics} />
          <PartnerCompanyStatuses company={company} canManage={canManageStatuses} />
          <section className="flex flex-col gap-2">
            <h2 className="text-row font-medium text-fg">{t('partners.directory.members')}</h2>
            <DataTable
              rows={members}
              rowKey={(user) => user.id}
              testIdPrefix="partner-directory-members-"
              columns={[
                { id: 'displayName', header: t('members.column.name'), priority: 'always', minWidth: '10rem',
                  cell: (user) => user.displayName },
                { id: 'role', header: t('members.column.role'), priority: 'always', minWidth: '8rem',
                  cell: (user) => user.role ? t(TENANT_ROLE_MESSAGE_KEYS[user.role]) : none },
              ]}
              empty={<EmptyState description={t('partners.directory.noMembers')} testIdPrefix="partner-directory-members-empty-" />}
            />
          </section>
        </div>
      </PageBody>
    </main>
  );
}
