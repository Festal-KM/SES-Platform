import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { t } from '@ses/i18n';
import { Button, Card, DataTable, EmptyState, Input, PageBody, Toolbar } from '@ses/ui';
import { resolveTenantCtxOutcome } from '../../../lib/auth/session';
import { HOME_PATH } from '../../../lib/home/hrefs';
import { listPartnerDirectory } from '../../../lib/partner-companies/directory';
import { partnerCompanyListQuerySchema } from '../../../lib/partner-companies/schemas';
import { PARTNER_LIST_TRAIL } from '../../../lib/shell/page-trail';
import { PageHeading } from '../_shell/page-heading';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: t('partners.companies.title') };

export default async function PartnerListPage({ searchParams }: {
  readonly searchParams: Promise<{ readonly q?: string | string[] }>;
}) {
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status === 'UNAUTHENTICATED') redirect('/signin');
  if (outcome.status === 'TWO_FACTOR_REQUIRED') redirect('/signin?step=2fa');
  if (outcome.ctx.partnerCompanyId !== null) redirect(HOME_PATH);

  const { q } = await searchParams;
  const parsed = partnerCompanyListQuerySchema.safeParse({ q: typeof q === 'string' ? q.slice(0, 100) : undefined });
  const query = parsed.success ? parsed.data.q ?? '' : '';
  const rows = await listPartnerDirectory(outcome.ctx, query);
  const none = t('partnerCompanies.value.none');

  return (
    <main className="py-6">
      <PageBody widthClass="full">
        <PageHeading trail={PARTNER_LIST_TRAIL} title={t('partners.companies.title')} />
        <div className="flex flex-col gap-3">
          <Toolbar
            testIdPrefix="partner-directory-"
            population={t('partners.directory.count').replace('{count}', String(rows.length))}
            filters={
              <form method="get" action="/partners" className="flex flex-wrap items-center gap-2">
                <Input type="search" name="q" defaultValue={query} maxLength={100}
                  className="min-h-11 w-64" aria-label={t('partners.directory.search')}
                  placeholder={t('partners.directory.search')} />
                <Button type="submit" variant="secondary" className="min-h-11">
                  {t('partners.directory.submit')}
                </Button>
                {query && <Link href="/partners" className="inline-flex min-h-11 items-center text-brand underline">
                  {t('partners.directory.clear')}
                </Link>}
              </form>
            }
          />
          <Card className="overflow-hidden">
            <DataTable
              rows={rows}
              rowKey={(row) => row.id}
              linkComponent={Link}
              testIdPrefix="partner-directory-"
              columns={[
                { id: 'name', header: t('partners.directory.company'), priority: 'always', minWidth: '10rem', nameCell: {
                  name: (row) => row.name, href: (row) => `/partners/${row.id}`, stretch: true,
                } },
                { id: 'contactName', header: t('partners.directory.representative'), priority: 'always', minWidth: '8rem',
                  cell: (row) => row.contactName ?? none },
                { id: 'contactEmail', header: t('partners.directory.distribution'), priority: 'always', minWidth: '12rem',
                  cell: (row) => row.contactEmail ?? none },
              ]}
              empty={<EmptyState
                description={t(query ? 'partners.directory.noResults' : 'partners.directory.empty')}
                testIdPrefix="partner-list-preparing-"
              />}
            />
          </Card>
        </div>
      </PageBody>
    </main>
  );
}
