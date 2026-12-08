import { createHash } from 'node:crypto';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { t } from '@ses/i18n';
import { PageBody } from '@ses/ui';
import { resolveTenantCtxOutcome } from '../../../lib/auth/session';
import { CALENDAR_TRAIL } from '../../../lib/shell/page-trail';
import { PageHeading } from '../_shell/page-heading';
import { loadCalendarEvents, removeCalendarEvent, saveCalendarEvent, searchCalendarGuests } from './calendar-actions';
import { CalendarScreen } from './calendar-screen';
import { todayInTokyo } from '../../../lib/calendar/calendar-date';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: t('calendar.title') };

export default async function CalendarPage() {
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status === 'UNAUTHENTICATED') redirect('/signin');
  if (outcome.status === 'TWO_FACTOR_REQUIRED') redirect('/signin?step=2fa');

  const { tenantId, partnerCompanyId, userId, role } = outcome.ctx;
  // 同じタブで別のアカウントや所属に切り替えた場合にも予定を再利用しない。
  const scope = createHash('sha256').update(JSON.stringify([tenantId, partnerCompanyId, userId])).digest('hex');

  return (
    <main className="py-3">
      <PageBody widthClass="full">
        <CalendarScreen key={scope} storageKey={`ses.calendar.preview.v1.${scope}`} today={todayInTokyo()} canEdit={role !== 'VIEWER'} loadEventsAction={loadCalendarEvents}
          searchGuestsAction={searchCalendarGuests} saveEventAction={saveCalendarEvent} removeEventAction={removeCalendarEvent} heading={<PageHeading trail={CALENDAR_TRAIL} title={t('calendar.title')} />} />
      </PageBody>
    </main>
  );
}
