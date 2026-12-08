import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { StatusBadge } from '@ses/ui';
import { t } from '@ses/i18n';
import { resolveTenantCtxOutcome } from '../../../lib/auth/session';
import { HOME_PATH } from '../../../lib/home/hrefs';
import { PARTNER_PROJECTS_TRAIL } from '../../../lib/shell/page-trail';
import { PageHeading } from '../_shell/page-heading';
import { partnerPrefectureLabel, partnerRemoteLabel } from '../../../lib/partner-lists/labels';
import { PROJECT_STATUS_MESSAGE_KEYS } from '../../../lib/projects/labels';
import { PartnerList } from '../_shell/partner-list';
import { partnerListQuery, readPartnerProjects } from '../../../lib/partner-lists/read';

import { projectListHref } from '../../../lib/projects/list-rows';
import { projectListQuerySchema } from '../../../lib/projects/schemas';
import { listSkills } from '../../../lib/skills/service';
import { SearchPanel } from '../projects/_search/search-panel';
import { searchExpandedCookieName } from '../projects/_search/saved-searches';
import { projectAppliedSearchDraft, projectSearchFilterOptions, projectSearchPanelMessages } from '../projects/list-props';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: t('partners.projects.title') };

export default async function PartnerProjectsPage({ searchParams }: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status === 'UNAUTHENTICATED') redirect('/signin');
  if (outcome.status === 'TWO_FACTOR_REQUIRED') redirect('/signin?step=2fa');
  if (outcome.ctx.partnerCompanyId !== null) redirect(HOME_PATH);

  const raw = await searchParams;
  const parsed = projectListQuerySchema.safeParse(raw);
  if (!parsed.success) redirect('/partner-projects');
  const projectQuery = { ...parsed.data, sourceKind: undefined, cursor: undefined, parallelOk: undefined };
  const query = { ...partnerListQuery(raw), limit: projectQuery.limit };
  const [data, skills, cookieStore] = await Promise.all([
    readPartnerProjects(outcome.ctx, projectQuery),
    listSkills(outcome.ctx, {}),
    cookies(),
  ]);
  const params = new URL(projectListHref({ ...projectQuery, page: undefined }, null), 'http://localhost').searchParams;
  params.delete('limit');
  const options = projectSearchFilterOptions(skills.items);
  const messages = projectSearchPanelMessages();
  const passThroughParams = [
    { name: 'limit', value: String(projectQuery.limit) },
    ...(projectQuery.recruitingOnly ? [{ name: 'recruitingOnly', value: '1' }] : []),
    ...(projectQuery.startFrom ? [{ name: 'startFrom', value: projectQuery.startFrom }] : []),
    ...(query.selected ? [{ name: 'selected', value: query.selected }] : []),
    ...(query.tab === 'copy' ? [{ name: 'panelTab', value: 'copy' }] : []),
  ];
  const none = t('partnerCompanies.value.none');

  const status = (row: (typeof data.rows)[number]) => row.status === 'CLOSED' ? 'CLOSED' : 'OPEN';
  const badge = (row: (typeof data.rows)[number]) => (
    <div><StatusBadge entity="project" state={status(row)} label={t(PROJECT_STATUS_MESSAGE_KEYS[status(row)])} /></div>
  );

  return <PartnerList widthClass="full" {...data} query={query} route="partner-projects"
    searchScope={{ tenantId: outcome.ctx.tenantId, userId: outcome.ctx.userId }}
    heading={<PageHeading trail={PARTNER_PROJECTS_TRAIL} title={t('partners.projects.title')} />}
    detailHref={(row) => `/projects/${row.id}`}
    summaryStatus={badge}
    projectSearch={{ params, panel: <SearchPanel
      path="/partner-projects"
      applied={projectAppliedSearchDraft(projectQuery)}
      options={options}
      passThroughParams={passThroughParams}
      storageTenantId={outcome.ctx.tenantId}
      storageUserId={outcome.ctx.userId}
      defaultExpanded={cookieStore.get(searchExpandedCookieName(outcome.ctx.userId))?.value !== '0'}
      messages={{ ...messages, chipLabels: { ...messages.chipLabels, skillOptions: options.skillOptions } }}
    /> }}
    searchLabel={t('partners.projects.search')} emptyLabel={t('partners.projects.empty')}
    columns={[
      { id: 'name', header: t('projects.list.column.name'), priority: 'always', minWidth: '14rem',
        nameCell: { name: (row) => row.name, href: (row) => `/projects/${row.id}`, stretch: true } },
      { id: 'status', header: t('projects.list.column.status'), priority: 'always', minWidth: '7rem',
        cell: badge },
      { id: 'requirements', header: t('projects.list.column.mustRequirements'), priority: 'always', minWidth: '12rem',
        whitespace: 'normal', cell: (row) => row.requirements.flatMap(({ skill }) => skill ? [skill.name] : []).join(' / ') || none },
      { id: 'startDate', header: t('projects.list.column.startDate'), priority: 'always', minWidth: '8rem',
        cell: (row) => row.startDate?.toISOString().slice(0, 10) ?? none },
      { id: 'prefecture', header: t('projects.list.column.location'), priority: 'always', minWidth: '8rem',
        cell: (row) => partnerPrefectureLabel(row.prefecture) ?? none },
      { id: 'remote', header: t('partners.list.remote'), priority: 'always', minWidth: '8rem',
        cell: (row) => partnerRemoteLabel(row.remoteMode) ?? none },
    ]} />;
}
