import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { t } from '@ses/i18n';
import { Button, Card, DataTable, EmptyState, Input, PageBody, Select } from '@ses/ui';
import { resolveTenantCtxOutcome } from '../../../../lib/auth/session';
import { HOME_PATH } from '../../../../lib/home/hrefs';
import { canManagePartnerDirectory, readPartnerDirectoryEntry } from '../../../../lib/partner-companies/directory';
import { partnerCompanyParamsSchema } from '../../../../lib/partner-companies/schemas';
import { PARTNER_DETAIL_TRAIL } from '../../../../lib/shell/page-trail';
import { TENANT_ROLE_MESSAGE_KEYS } from '../../../../lib/tenants/labels';
import { PageHeading } from '../../_shell/page-heading';

import { savePartnerDirectoryPreferences } from './actions';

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
  const canManage = canManagePartnerDirectory(outcome.ctx);
  const fields = [
    { label: t('partners.directory.company'), value: company.name },
    { label: t('partners.directory.representative'), value: company.contactName ?? none },
    { label: t('partners.directory.distribution'), value: company.contactEmail ?? none },
    { label: t('partners.directory.status'),
      value: t(company.externalContentVisible ? 'partners.directory.public' : 'partners.directory.private') },
  ];

  return (
    <main className="py-6">
      <PageBody widthClass="full">
        <PageHeading trail={PARTNER_DETAIL_TRAIL} title={company.name} />
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3 p-4">
            <h2 className="text-title font-semibold text-fg">{t('partners.directory.basics')}</h2>
            <dl className="grid gap-3 sm:grid-cols-4">
              {fields.map(({ label, value }) => (
                <div key={label} className="flex min-w-0 flex-col gap-1">
                  <dt className="text-cell text-fg-muted">{label}</dt>
                  <dd className="wrap-anywhere text-row text-fg">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
          {canManage && (
            <details className="rounded-md border border-border p-4">
              <summary className="cursor-pointer text-row font-medium">{t('partners.directory.manage')}</summary>
              <form action={savePartnerDirectoryPreferences.bind(null, company.id)}
                className="mt-3 flex flex-wrap items-end gap-3">
                <label className="flex flex-col gap-1 text-cell">
                  {t('partners.directory.status')}
                  <Select name="status" defaultValue={company.externalContentVisible ? 'public' : 'private'}
                    className="min-h-11">
                    <option value="public">{t('partners.directory.public')}</option>
                    <option value="private">{t('partners.directory.private')}</option>
                  </Select>
                </label>
                <label className="flex flex-col gap-1 text-cell">
                  {t('partners.directory.billing')}
                  <Input name="billingEmail" type="email" maxLength={254} defaultValue={company.billingEmail ?? ''}
                    className="min-h-11" />
                </label>
                <Button type="submit" className="min-h-11">{t('partners.directory.save')}</Button>
              </form>
            </details>
          )}
          <section className="flex flex-col gap-2">
            <h2 className="text-title font-semibold text-fg">{t('partners.directory.members')}</h2>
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
