import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { t } from '@ses/i18n';
import { Avatar, DataTable, EmptyState, Icon, ICON_CONTROL_CLASSES, PageBody } from '@ses/ui';
import { Tooltip } from '@ses/ui/client';
import { resolveTenantCtxOutcome } from '../../../../lib/auth/session';
import { HOME_PATH } from '../../../../lib/home/hrefs';
import { canManagePartnerDirectory, readPartnerDirectoryEntry } from '../../../../lib/partner-companies/directory';
import { partnerCompanyParamsSchema } from '../../../../lib/partner-companies/schemas';
import { PARTNER_DETAIL_TRAIL } from '../../../../lib/shell/page-trail';
import { executionDenialMessageKey } from '../../../../lib/api/guards';
import { chatHref } from '../../../../lib/chat/screen-query';
import { canPostChatMessage } from '../../../../lib/chat/policy';
import { displayInitials } from '../../../../lib/format/initials';
import { ChatOpenDmButton } from '../../chat/chat-open-dm-button';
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

  const { company, members, companyThreadId } = entry;
  const none = t('partnerCompanies.value.none');
  const canManageBasics = canManagePartnerDirectory(outcome.ctx, 'basic');
  const canManageStatuses = canManagePartnerDirectory(outcome.ctx, 'status');
  const canOpenDm = canPostChatMessage(outcome.ctx.role)
    && executionDenialMessageKey(outcome.ctx.lifecycleState) === null;

  return (
    <main className="py-6">
      <PageBody widthClass="full">
        <PageHeading trail={PARTNER_DETAIL_TRAIL} title={company.name}
          titleAccessory={companyThreadId && (
            <Tooltip content={t('partners.directory.openCompanyChat')}>
              <Link href={chatHref({ thread: companyThreadId })}
                className={`${ICON_CONTROL_CLASSES} min-h-11 min-w-11`}
                aria-label={t('partners.directory.openCompanyChat')}
                data-testid="partner-directory-company-chat">
                <Icon name="message-square" />
              </Link>
            </Tooltip>
          )} />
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
                  cell: (user) => (
                    <div className="flex items-center gap-2">
                      <Avatar initials={displayInitials(user.displayName)} title={user.displayName} />
                      <span className="wrap-anywhere">{user.displayName}</span>
                    </div>
                  ) },
                { id: 'email', header: t('members.column.email'), priority: 'always', minWidth: '12rem',
                  whitespace: 'normal', cell: (user) => <span className="wrap-anywhere">{user.email}</span> },
                { id: 'phoneNumber', header: t('partners.directory.memberPhone'), priority: 'always', minWidth: '9rem',
                  cell: (user) => user.phoneNumber ?? none },
                { id: 'chat', header: t('partners.directory.memberChat'), priority: 'always', minWidth: '5rem',
                  cell: (user) => canOpenDm ? (
                    <div className="inline-block [&_button]:min-h-11 [&_button]:min-w-11 [&_button]:justify-center">
                      <ChatOpenDmButton userId={user.id} label={`${user.displayName} ${t('partners.directory.openIndividualChat')}`}
                        tooltip={t('partners.directory.openIndividualChat')} failedLabel={t('chat.people.openDmFailed')}>
                        <Icon name="message-square" />
                      </ChatOpenDmButton>
                    </div>
                  ) : none },
              ]}
              empty={<EmptyState description={t('partners.directory.noMembers')} testIdPrefix="partner-directory-members-empty-" />}
            />
          </section>
        </div>
      </PageBody>
    </main>
  );
}
