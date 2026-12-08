import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { t } from '@ses/i18n';
import {
  Card, cn, CONTENT_PADDING_Y_CLASS, DataTable, DETAIL_PANE_VIEWPORT_CLASSES,
  EmptyState, Field, Input, NAV_TAB_CLASSES, NAV_TAB_CURRENT_CLASSES, PageBody,
  PAGE_BODY_ASIDE_ROW_CLASSES_BY_FROM, PAGE_BODY_ASIDE_WIDTH_CLASSES, PAGE_BODY_SPLIT_MAIN_CLASSES_BY_FROM,
  Pagination, SECONDARY_BUTTON_LINK_CLASSES, Select, type DataTableColumn,
} from '@ses/ui';
import { PARTNER_LIST_LIMIT, type PartnerListQuery } from '../../../lib/partner-lists/read';
import { pageNumbers } from '../../../lib/projects/pagination';
import { PROJECT_REMOTE_MODE_MESSAGE_KEYS, PROJECT_STATUS_MESSAGE_KEYS } from '../../../lib/projects/labels';
import { EngineerSearchPanel } from '../engineers/engineer-search-panel';
import { ProjectPagination } from '../projects/project-pagination';
import { CopySummaryPane } from '../_shared/copy-summary-pane';
import {
  SUMMARY_PANEL_KV_KEY_CLASSES, SUMMARY_PANEL_KV_ROW_CLASSES, SUMMARY_PANEL_KV_VALUE_CLASSES,
} from '../_shared/summary-panel-classes';

export function PartnerList<Row extends { readonly id: string }>({
  heading, rows, total, page, query, searchLabel, emptyLabel, route, columns, detailHref, searchScope, widthClass, summaryTitle, summaryStatus, extraSummary,
}: {
  readonly heading: ReactNode;
  readonly widthClass: ComponentProps<typeof PageBody>['widthClass'];
  readonly rows: readonly Row[];
  readonly total: number;
  readonly page: number;
  readonly query: PartnerListQuery;
  readonly searchLabel: string;
  readonly emptyLabel: string;
  readonly route: 'partner-projects' | 'partner-engineers';
  readonly columns: readonly DataTableColumn<Row>[];
  readonly searchScope: { readonly tenantId: string; readonly userId: string };
  readonly summaryTitle?: (row: Row) => string;
  readonly summaryStatus?: (row: Row) => ReactNode;
  readonly extraSummary?: (row: Row) => readonly { label: string; value: string }[];
  readonly detailHref: (row: Row) => string;
}) {
  const projects = route === 'partner-projects';
  const path = `/${route}` as const;
  const last = Math.max(1, Math.ceil(total / query.limit));
  const selected = rows.find((row) => row.id === query.selected) ?? rows[0] ?? null;
  const filterParams = new URLSearchParams();
  if (query.q) filterParams.set('q', query.q);
  if (query.status) filterParams.set('status', query.status);
  if (query.remote) filterParams.set('remote', query.remote);
  const filtersApplied = filterParams.size > 0;
  const activeFilters = [...filterParams].map(([key, value]) => {
    const remaining = new URLSearchParams(filterParams);
    remaining.delete(key);
    const label = key === 'status' && query.status ? t(PROJECT_STATUS_MESSAGE_KEYS[query.status])
      : key === 'remote' && query.remote ? t(PROJECT_REMOTE_MODE_MESSAGE_KEYS[query.remote]) : value;
    if (query.limit !== PARTNER_LIST_LIMIT) remaining.set('limit', String(query.limit));
    return { key, label, href: remaining.size ? `${path}?${remaining}` : path };
  });
  const href = (target: number, { id, tab = query.tab, limit = query.limit }: {
    id?: string; tab?: string; limit?: number;
  } = {}) => {
    const params = new URLSearchParams();
    if (query.q) params.set('q', query.q);
    if (query.status) params.set('status', query.status);
    if (query.remote) params.set('remote', query.remote);
    if (limit !== PARTNER_LIST_LIMIT) params.set('limit', String(limit));
    if (target > 1) params.set('page', String(target));
    if (id) params.set('selected', id);
    if (tab === 'copy') params.set('panelTab', 'copy');
    return params.size ? `${path}?${params}` : path;
  };
  const title = (row: Row) => summaryTitle?.(row) ?? columns[0]?.nameCell?.name(row) ?? '';
  const summary = selected === null ? [] : [...(extraSummary?.(selected) ?? []), ...columns.flatMap((column) => {
    const value = column.cell?.(selected);
    return typeof value === 'string' ? [{ label: column.header, value }] : [];
  })];
  const range = t('projects.list.pagination.range').replace('{total}', String(total))
    .replace('{from}', String(rows.length ? (page - 1) * query.limit + 1 : 0))
    .replace('{to}', String(rows.length ? (page - 1) * query.limit + rows.length : 0));

  return (
    <main className={cn(CONTENT_PADDING_Y_CLASS, 'min-h-full bg-bg-subtle')}>
      <PageBody widthClass={widthClass}>
        {heading}
        <div className={cn(PAGE_BODY_ASIDE_ROW_CLASSES_BY_FROM.lg, 'gap-4 lg:items-start')}>
          <div className={cn(PAGE_BODY_SPLIT_MAIN_CLASSES_BY_FROM.lg, 'flex flex-col gap-4')}>
            <Card className="w-full">
              <EngineerSearchPanel activeFilters={activeFilters} scope={searchScope} path={path} initiallyExpanded={projects}
                options={{ skills: [], availability: [], prefecture: [], skillMode: [],
                  remote: Object.entries(PROJECT_REMOTE_MODE_MESSAGE_KEYS).map(([value, label]) => ({ value, label: t(label) })) }}>
                <form id="engineer-search-form" data-testid="engineer-list-filters" method="get" action={path}
                  key={filterParams.toString()} className="flex flex-col gap-3">
                  {query.limit !== PARTNER_LIST_LIMIT && <input type="hidden" name="limit" value={query.limit} />}
                  {projects && <h2 className="m-0 bg-bg-subtle p-3 text-row font-semibold">{t('partners.list.basicSearch')}</h2>}
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    <Field label={searchLabel}>
                      <Input name="q" type="search" aria-label={searchLabel} placeholder={searchLabel}
                        defaultValue={query.q} maxLength={100} className="min-h-11" />
                    </Field>
                    {projects && (
                      <Field label={t('projects.list.column.status')}>
                        <Select name="status" defaultValue={query.status ?? ''} className="min-h-11">
                          <option value="">{t('partners.list.all')}</option>
                          {Object.entries(PROJECT_STATUS_MESSAGE_KEYS).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
                        </Select>
                      </Field>
                    )}
                    <Field label={t('partners.list.remote')}>
                      <Select name="remote" defaultValue={query.remote ?? ''} className="min-h-11">
                        <option value="">{t('partners.list.all')}</option>
                        {Object.entries(PROJECT_REMOTE_MODE_MESSAGE_KEYS).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
                      </Select>
                    </Field>
                  </div>
                </form>
              </EngineerSearchPanel>
            </Card>
            <Card className="overflow-hidden">
              <DataTable rows={rows} rowKey={(row) => row.id} linkComponent={Link} testIdPrefix={`${route}-`}
                columns={columns.map((column) => column.nameCell === undefined ? column : ({
                  ...column, nameCell: { ...column.nameCell, href: (row: Row) => href(page, { id: row.id }) },
                }))}
                className="[&_tbody_tr]:border-b [&_tbody_tr]:border-border-row [&_td]:py-3 [&_thead]:bg-bg"
                containerClassName="rounded-none border-x-0"
                rowAttributes={(row) => ({ 'data-selected': row.id === selected?.id ? 'true' : undefined,
                  'data-state': row.id === selected?.id ? 'selected' : undefined })}
                empty={<EmptyState description={filtersApplied ? t('partners.list.noResults') : emptyLabel}
                  testIdPrefix={projects ? 'partner-projects-preparing-' : 'partner-engineers-preparing-'} />} />
              {projects ? <ProjectPagination model={{
                current: page, last, limit: query.limit, range,
                sizeLabel: t('projects.list.pagination.size'),
                sizes: [25, 50, 100].map((limit) => ({
                  value: limit, label: t('projects.list.pagination.sizeValue').replace('{count}', String(limit)),
                  href: href(1, { limit }),
                })),
                pages: pageNumbers(page, last).map((value) => value === null ? null : { value, href: href(value) }),
                first: page > 1 ? href(1) : null, previous: page > 1 ? href(page - 1) : null,
                next: page < last ? href(page + 1) : null, final: page < last ? href(last) : null,
                labels: { nav: t('projects.list.pagination.nav'), first: t('projects.list.pagination.first'),
                  previous: t('projects.list.pagination.previous'), next: t('projects.list.nextPage'),
                  last: t('projects.list.pagination.last'), page: t('projects.list.pagination.page'),
                  ellipsis: t('projects.list.pagination.ellipsis') },
                loading: t('projects.list.pagination.loading'), failed: t('projects.list.pagination.failed'),
              }} /> : (
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-fg-muted">
                  {last > 1 && <Pagination linkComponent={Link} testIdPrefix="partner-engineers-"
                    prevHref={page > 1 ? href(1) : null} prevLabel={t('projects.list.pagination.first')}
                    nextHref={page < last ? href(page + 1) : null} nextLabel={t('projects.list.nextPage')} />}
                  {t('partners.list.count').replace('{count}', String(total))}
                </div>
              )}
            </Card>
          </div>
          <aside className={cn(PAGE_BODY_ASIDE_WIDTH_CLASSES, DETAIL_PANE_VIEWPORT_CLASSES, 'bg-bg-subtle')}>
            <Card className="flex h-full min-h-0 flex-col overflow-hidden" data-testid={`${route}-summary`}>
              {selected === null ? (
                <p className="m-0 p-4 text-body text-fg-muted">{t(projects ? 'projects.list.panel.empty' : 'engineers.list.panel.empty')}</p>
              ) : (
                <>
                  <div className="flex shrink-0 flex-col gap-2 p-4">
                    <h2 className="m-0 min-w-0 wrap-anywhere text-lg font-bold text-fg">{title(selected)}</h2>
                    {summaryStatus?.(selected)}
                  </div>
                  <nav className="flex shrink-0 items-stretch gap-4 border-b border-border px-4">
                    {(['basic', 'copy'] as const).map((tab) => (
                      <Link key={tab} href={href(page, { id: selected.id, tab })}
                        aria-current={query.tab === tab ? 'page' : undefined}
                        className={query.tab === tab ? NAV_TAB_CURRENT_CLASSES : NAV_TAB_CLASSES}>
                        {t(tab === 'basic' ? 'projects.list.panel.tab.basic' : 'projects.list.panel.tab.copy')}
                      </Link>
                    ))}
                  </nav>
                  {query.tab === 'copy' ? (
                    <CopySummaryPane kind={projects ? 'project' : 'engineer'}
                      text={[title(selected), ...summary.map(({ label, value }) => `${label} ${value}`)].join('\n')}
                      messages={{ label: t('projects.list.panel.tab.copy'), hint: t('engineers.list.panel.copy.hint'),
                        copy: t('projects.list.panel.copy.action'), copied: t('projects.list.panel.copy.copied'),
                        failed: t('projects.list.panel.copy.failed') }} />
                  ) : (
                    <dl className="m-0 flex min-h-0 flex-1 flex-col overflow-y-auto px-4">
                      {summary.map(({ label, value }) => (
                        <div key={label} className={SUMMARY_PANEL_KV_ROW_CLASSES}>
                          <dt className={SUMMARY_PANEL_KV_KEY_CLASSES}>{label}</dt>
                          <dd className={SUMMARY_PANEL_KV_VALUE_CLASSES}>{value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <div className="shrink-0 border-t border-border p-4">
                    <Link href={detailHref(selected)} className={cn(SECONDARY_BUTTON_LINK_CLASSES, 'w-full')}>{t('partners.list.openDetail')}</Link>
                  </div>
                </>
              )}
            </Card>
          </aside>
        </div>
      </PageBody>
    </main>
  );
}
