import Link from 'next/link';
import { redirect } from 'next/navigation';
import { t } from '@ses/i18n';
import { Button, Card, DataTable, Input, PageBody } from '@ses/ui';
import { resolveTenantCtxOutcome } from '../../../lib/auth/session';
import { anonymizedAttributeRows } from '../../../lib/anonymize/labels';
import { numberedListPagination } from '../../../lib/api/numbered-list-pagination';
import { listPublishedEngineers } from '../../../lib/engineers/publication';
import { ListPagination } from '../_shared/list-pagination';
import { PageHeading } from '../_shell/page-heading';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function PublishedEngineersPage({ searchParams }: {
  readonly searchParams: Promise<{ readonly q?: string | string[]; readonly page?: string; readonly limit?: string }>;
}) {
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status === 'UNAUTHENTICATED') redirect('/signin');
  if (outcome.status === 'TWO_FACTOR_REQUIRED') redirect('/signin?step=2fa');
  if (outcome.ctx.partnerCompanyId === null) redirect('/engineers');
  const query = await searchParams;
  const q = typeof query.q === 'string' ? query.q.trim().slice(0, 100) : '';
  const normalized = q.normalize('NFKC').toLowerCase();
  const limit = query.limit === '100' ? 100 : query.limit === '25' ? 25 : 50;
  const snapshots = await listPublishedEngineers(outcome.ctx);
  const matching = snapshots
    .filter(({ skills }) => !normalized || skills.some(({ name }) => name.normalize('NFKC').toLowerCase().includes(normalized)))
    .map((snapshot) => {
      const { skills, yearsBand, priceBand, availabilityBand, location } =
        anonymizedAttributeRows({ ...snapshot, updatedOn: '' });
      return { skills: skills.join('、'), yearsBand, priceBand, availabilityBand, location };
    })
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b), 'ja'));
  const requested = typeof query.page === 'string' && /^\d{1,7}$/u.test(query.page) ? Number(query.page) : 1;
  const page = Math.max(1, Math.min(requested, Math.ceil(matching.length / limit)));
  const rows = matching.slice((page - 1) * limit, page * limit).map((row, index) => ({ ...row, key: String(index) }));
  const pagination = numberedListPagination({ page, limit, total: matching.length, displayed: rows.length },
    (target, size = limit) => `/published-engineers?${new URLSearchParams({ q, page: String(target), limit: String(size) })}`);

  return (
    <main className="py-6">
      <PageBody widthClass="full">
        <div className="flex flex-col gap-4">
          <PageHeading trail={[{ labelKey: 'engineers.breadcrumb.home', href: '/' },
            { labelKey: 'engineers.publication.received', href: null }]} title={t('engineers.publication.received')} />
          <form action="/published-engineers" method="get" className="flex flex-wrap items-center gap-2">
            <Input name="q" type="search" defaultValue={q} maxLength={100}
              aria-label={t('engineers.publication.search')} placeholder={t('engineers.publication.search')} />
            <Button type="submit" variant="secondary">{t('projects.list.search.submit')}</Button>
          </form>
          <Card>
            <DataTable rows={rows} rowKey={(row) => row.key} linkComponent={Link} testIdPrefix="published-engineer-"
              empty={<p className="p-4 text-body text-fg-muted">{t('engineers.publication.empty')}</p>}
              columns={[
                { id: 'skills', header: t('engineers.publication.skills'), priority: 'always', minWidth: '8rem', cell: (row) => row.skills || t('partnerCompanies.value.none') },
                { id: 'years', header: t('engineers.publication.years'), priority: 'always', minWidth: '8rem', cell: (row) => row.yearsBand },
                { id: 'price', header: t('engineers.publication.price'), priority: 'always', minWidth: '8rem', cell: (row) => row.priceBand },
                { id: 'availability', header: t('engineers.publication.availability'), priority: 'always', minWidth: '8rem', cell: (row) => row.availabilityBand },
                { id: 'location', header: t('engineers.publication.location'), priority: 'always', minWidth: '8rem', cell: (row) => row.location },
              ]} />
          </Card>
          {matching.length > 0 && <ListPagination model={pagination} kind="partner" />}
        </div>
      </PageBody>
    </main>
  );
}
