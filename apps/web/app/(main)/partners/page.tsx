import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { t } from '@ses/i18n';
import { Badge, DataTable, EmptyState, PageBody, Toolbar } from '@ses/ui';
import { numberedListPagination } from '../../../lib/api/numbered-list-pagination';
import { resolveTenantCtxOutcome } from '../../../lib/auth/session';
import { HOME_PATH } from '../../../lib/home/hrefs';
import { listPartnerDirectory } from '../../../lib/partner-companies/directory';
import { PARTNER_DIRECTORY_DEFAULT_LIMIT, partnerDirectoryHref } from '../../../lib/partner-companies/directory-hrefs';
import { partnerCompanyListQuerySchema } from '../../../lib/partner-companies/schemas';
import { PARTNER_LIST_TRAIL } from '../../../lib/shell/page-trail';
import { PartnerDirectoryCopy, PartnerDirectoryRows } from './partner-directory-rows';
import { PartnerDirectorySearch } from './partner-directory-search';
import { ListPagination } from '../_shared/list-pagination';
import { PageHeading } from '../_shell/page-heading';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: t('partners.companies.title') };

export default async function PartnerListPage({ searchParams }: {
  readonly searchParams: Promise<{ readonly q?: string | string[]; readonly page?: string | string[]; readonly limit?: string | string[] }>;
}) {
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status === 'UNAUTHENTICATED') redirect('/signin');
  if (outcome.status === 'TWO_FACTOR_REQUIRED') redirect('/signin?step=2fa');
  if (outcome.ctx.partnerCompanyId !== null) redirect(HOME_PATH);

  const { q, page: pageParam, limit: limitParam } = await searchParams;
  const parsed = partnerCompanyListQuerySchema.safeParse({ q: typeof q === 'string' ? q.slice(0, 100) : undefined });
  const query = parsed.success ? parsed.data.q ?? '' : '';
  const requestedPage = typeof pageParam === 'string' && /^\d{1,7}$/.test(pageParam)
    ? Math.max(1, Number(pageParam)) : 1;
  const limit = limitParam === '50' ? 50 : limitParam === '100' ? 100 : PARTNER_DIRECTORY_DEFAULT_LIMIT;
  const { rows, total, page } = await listPartnerDirectory(outcome.ctx, query, requestedPage, limit);
  const pagination = numberedListPagination({ page, limit, total, displayed: rows.length },
    (target, size = limit) => partnerDirectoryHref(query, target, size));
  const none = t('partnerCompanies.value.none');

  return (
    <main className="py-6">
      <PageBody widthClass="full">
        <PageHeading trail={PARTNER_LIST_TRAIL} title={t('partners.companies.title')} />
        <div className="flex flex-col gap-3">
          <Toolbar
            testIdPrefix="partner-directory-"
            population={t('partners.directory.count').replace('{count}', String(total))}
            filters={<PartnerDirectorySearch initialQuery={query} limit={limit} />}
          />
          <PartnerDirectoryRows>
            <DataTable
              className="[&_tbody_td]:py-3"
              rows={rows}
              rowKey={(row) => row.id}
              linkComponent={Link}
              testIdPrefix="partner-directory-"
              columns={[
                { id: 'name', header: t('partners.directory.company'), priority: 'always', minWidth: '10rem', nameCell: {
                  name: (row) => row.name, href: (row) => `/partners/${row.id}`,
                  trailing: (row) => <PartnerDirectoryCopy value={row.name} label={t('partners.directory.company')} />,
                } },
                { id: 'contactName', header: t('partners.directory.representative'), priority: 'always', minWidth: '8rem',
                  cell: (row) => row.contactName ?? none },
                { id: 'contactEmail', header: t('partners.directory.distribution'), priority: 'always', minWidth: '12rem',
                  cell: (row) => row.contactEmail ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="wrap-anywhere">{row.contactEmail}</span>
                      <PartnerDirectoryCopy value={row.contactEmail} label={t('partners.directory.distribution')} />
                    </div>
                  ) : none },
                { id: 'billingEmail', header: t('partners.directory.billing'), priority: 'always', minWidth: '12rem',
                  cell: (row) => row.billingEmail ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="wrap-anywhere">{row.billingEmail}</span>
                      <PartnerDirectoryCopy value={row.billingEmail} label={t('partners.directory.billing')} />
                    </div>
                  ) : none },
                { id: 'status', header: t('partners.directory.publication'), priority: 'always', minWidth: '7rem',
                  cell: (row) => <Badge variant={row.externalContentVisible ? 'success' : 'neutral'}>
                    {t(row.externalContentVisible ? 'partners.directory.public' : 'partners.directory.private')}
                  </Badge> },
                { id: 'nda', header: t('partners.directory.ndaColumn'), priority: 'always', minWidth: '7rem',
                  cell: (row) => <AgreementBadge signed={row.ndaSigned} /> },
                { id: 'masterAgreement', header: t('partners.directory.masterAgreement'), priority: 'always', minWidth: '6rem',
                  cell: (row) => <AgreementBadge signed={row.masterAgreementSigned} /> },
              ]}
              empty={<EmptyState
                description={t(query ? 'partners.directory.noResults' : 'partners.directory.empty')}
                testIdPrefix="partner-list-preparing-"
              />}
            />
            {total > 0 && <ListPagination model={pagination} kind="partner" />}
          </PartnerDirectoryRows>
        </div>
      </PageBody>
    </main>
  );
}


function AgreementBadge({ signed }: { readonly signed: boolean }) {
  return (
    <Badge variant={signed ? 'success' : 'neutral'}>
      {t(signed ? 'partners.directory.signed' : 'partners.directory.unsigned')}
    </Badge>
  );
}
