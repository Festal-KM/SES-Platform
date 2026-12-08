import Link from 'next/link';
import type { ReactNode } from 'react';
import { t } from '@ses/i18n';
import { Button, Card, DataTable, EmptyState, Input, PageBody, Pagination, Toolbar, type DataTableColumn } from '@ses/ui';
import { PARTNER_LIST_LIMIT, type PartnerListQuery } from '../../../lib/partner-lists/read';

export function PartnerList<Row extends { readonly id: string }>({
  heading, rows, total, page, query, searchLabel, emptyLabel, route, columns,
}: {
  readonly heading: ReactNode;
  readonly rows: readonly Row[];
  readonly total: number;
  readonly page: number;
  readonly query: PartnerListQuery;
  readonly searchLabel: string;
  readonly emptyLabel: string;
  readonly route: 'partner-projects' | 'partner-engineers';
  readonly columns: readonly DataTableColumn<Row>[];
}) {
  const path = `/${route}`;
  const href = (target: number) => {
    const params = new URLSearchParams();
    if (query.q) params.set('q', query.q);
    if (target > 1) params.set('page', String(target));
    return params.size ? `${path}?${params}` : path;
  };
  return (
    <main className="py-6">
      <PageBody widthClass="full">
        {heading}
        <div className="flex flex-col gap-3">
          <Toolbar testIdPrefix={`${route}-`}
            population={t('partners.list.count').replace('{count}', String(total))}
            filters={
              <form method="get" action={path} className="flex flex-wrap items-center gap-2">
                <Input name="q" type="search" aria-label={searchLabel} placeholder={searchLabel}
                  defaultValue={query.q} maxLength={100} className="min-h-11 w-64" />
                <Button type="submit" variant="secondary" className="min-h-11">{t('partners.list.search')}</Button>
                {query.q && <Link href={path} className="inline-flex min-h-11 items-center text-row text-brand underline">{t('partners.list.clear')}</Link>}
              </form>
            } />
          <Card className="overflow-hidden">
            <DataTable rows={rows} rowKey={(row) => row.id} columns={columns} linkComponent={Link}
              testIdPrefix={`${route}-`}
              empty={<EmptyState description={query.q ? t('partners.list.noResults') : emptyLabel}
                testIdPrefix={route === 'partner-projects' ? 'partner-projects-preparing-' : 'partner-engineers-preparing-'} />} />
            {total > PARTNER_LIST_LIMIT && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
                <p className="text-cell text-fg-muted">
                  {t('projects.list.pagination.range').replace('{total}', String(total))
                    .replace('{from}', String((page - 1) * PARTNER_LIST_LIMIT + 1))
                    .replace('{to}', String((page - 1) * PARTNER_LIST_LIMIT + rows.length))}
                </p>
                <Pagination linkComponent={Link} testIdPrefix={`${route}-`}
                  prevHref={page > 1 ? href(page - 1) : null} prevLabel={t('projects.list.pagination.previous')}
                  nextHref={page * PARTNER_LIST_LIMIT < total ? href(page + 1) : null} nextLabel={t('projects.list.nextPage')} />
              </div>
            )}
          </Card>
        </div>
      </PageBody>
    </main>
  );
}
