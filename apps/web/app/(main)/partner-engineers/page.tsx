import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { t } from '@ses/i18n';
import { resolveTenantCtxOutcome } from '../../../lib/auth/session';
import { HOME_PATH } from '../../../lib/home/hrefs';
import { PARTNER_ENGINEERS_TRAIL } from '../../../lib/shell/page-trail';
import { PageHeading } from '../_shell/page-heading';
import { PROJECT_REMOTE_MODE_MESSAGE_KEYS } from '../../../lib/projects/labels';
import { PartnerList } from '../_shell/partner-list';
import { partnerListQuery, readPartnerEngineers } from '../../../lib/partner-lists/read';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: t('partners.engineers.title') };

export default async function PartnerEngineersPage({ searchParams }: {
  readonly searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>;
}) {
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status === 'UNAUTHENTICATED') redirect('/signin');
  if (outcome.status === 'TWO_FACTOR_REQUIRED') redirect('/signin?step=2fa');
  if (outcome.ctx.partnerCompanyId !== null) redirect(HOME_PATH);

  const query = partnerListQuery(await searchParams);
  const data = await readPartnerEngineers(outcome.ctx, query);
  const none = t('partnerCompanies.value.none');

  return <PartnerList {...data} query={query} route="partner-engineers"
    heading={<PageHeading trail={PARTNER_ENGINEERS_TRAIL} title={t('partners.engineers.title')} />}
    searchLabel={t('partners.engineers.search')} emptyLabel={t('partners.engineers.empty')}
    columns={[
      { id: 'skills', header: t('engineers.skills.column.skill'), priority: 'always', minWidth: '14rem',
        nameCell: { name: (row) => row.skills.map((skill) => `${skill.name}（${t('partners.engineers.years').replace('{years}', String(skill.years))}）`).join(' / ') || none,
          href: (row) => `/proposals/${row.proposalId}`, stretch: true } },
      { id: 'availableFrom', header: t('engineers.copy.availableFrom'), priority: 'always', minWidth: '8rem',
        cell: (row) => row.availableFrom?.toISOString().slice(0, 10) ?? none },
      { id: 'prefecture', header: t('partners.engineers.column.workLocation'), priority: 'always', minWidth: '8rem',
        cell: (row) => [row.prefecture, remoteModeLabel(row.remoteMode)].filter(Boolean).join(' / ') || none },
      { id: 'project', header: t('proposals.list.column.project'), priority: 'always', minWidth: '10rem',
        whitespace: 'normal', cell: (row) => row.proposal.project.name },
    ]} />;
}

function remoteModeLabel(mode: string | null) {
  if (mode === 'ONSITE_ONLY' || mode === 'PARTIAL_REMOTE' || mode === 'FULL_REMOTE') return t(PROJECT_REMOTE_MODE_MESSAGE_KEYS[mode]);
  return null;
}
