import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { t } from '@ses/i18n';
import { resolveTenantCtxOutcome } from '../../../lib/auth/session';
import { HOME_PATH } from '../../../lib/home/hrefs';
import { PARTNER_ENGINEERS_TRAIL } from '../../../lib/shell/page-trail';
import { PageHeading } from '../_shell/page-heading';
import { partnerPrefectureLabel, partnerRemoteLabel } from '../../../lib/partner-lists/labels';
import { SkillBadges } from '../_shared/skill-badges';
import { PartnerList } from '../_shell/partner-list';
import { partnerListQuery, readPartnerEngineers } from '../../../lib/partner-lists/read';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: t('partners.engineers.title') };

export default async function PartnerEngineersPage({ searchParams }: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status === 'UNAUTHENTICATED') redirect('/signin');
  if (outcome.status === 'TWO_FACTOR_REQUIRED') redirect('/signin?step=2fa');
  if (outcome.ctx.partnerCompanyId !== null) redirect(HOME_PATH);

  const query = partnerListQuery(await searchParams);
  const data = await readPartnerEngineers(outcome.ctx, query);
  const none = t('partnerCompanies.value.none');

  return <PartnerList widthClass="full" {...data} query={query} route="partner-engineers"
    searchScope={{ tenantId: outcome.ctx.tenantId, userId: outcome.ctx.userId }}
    heading={<PageHeading trail={PARTNER_ENGINEERS_TRAIL} title={t('partners.engineers.title')} />}
    detailHref={(row) => `/proposals/${row.proposalId}`}
    extraSummary={(row) => [{ label: t('engineers.skills.column.skill'),
      value: row.skills.map((skill) => `${skill.name}（${t('partners.engineers.years').replace('{years}', String(skill.years))}）`).join(' / ') || none }]}
    searchLabel={t('partners.engineers.search')} emptyLabel={t('partners.engineers.empty')}
    columns={[
      { id: 'project', header: t('proposals.list.column.project'), priority: 'always', minWidth: '12rem',
        nameCell: { name: (row) => row.proposal.project.name, href: (row) => `/proposals/${row.proposalId}`, stretch: true } },
      { id: 'skills', header: t('engineers.skills.column.skill'), priority: 'always', minWidth: '14rem',
        cell: (row) => <SkillBadges skills={row.skills.slice(0, 5).map((skill) => skill.name)} skillCount={row.skills.length}
          valueNone={none} testIdPrefix="partner-engineers-" rowKey={row.id} /> },
      { id: 'availableFrom', header: t('engineers.copy.availableFrom'), priority: 'always', minWidth: '8rem',
        cell: (row) => row.availableFrom?.toISOString().slice(0, 10) ?? none },
      { id: 'prefecture', header: t('partners.engineers.column.workLocation'), priority: 'always', minWidth: '8rem',
        cell: (row) => [partnerPrefectureLabel(row.prefecture), partnerRemoteLabel(row.remoteMode)].filter(Boolean).join(' / ') || none },
    ]} />;
}
