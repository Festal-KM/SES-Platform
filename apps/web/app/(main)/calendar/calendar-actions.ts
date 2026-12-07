'use server';

import { withTenant } from '@ses/db';
import { z } from 'zod';
import { resolveTenantCtxOutcome } from '../../../lib/auth/session';
import { meetingLink } from '../../../lib/calendar/calendar-event';

const clock = z.union([z.iso.time({ precision: -1 }), z.literal('')]);
const eventInput = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1).max(120),
  day: z.iso.date(),
  start: clock,
  end: clock,
  meeting: z.string().max(2048),
  shared: z.boolean(),
}).refine(({ start, end, meeting }) =>
  ((start === '' && end === '') || (start !== '' && end > start))
    && (meeting === '' || meetingLink(meeting) !== null));

export async function loadCalendarEvents(first: string, last: string) {
  const range = z.tuple([z.iso.date(), z.iso.date()]).safeParse([first, last]);
  if (!range.success || first > last
    || Date.parse(last) - Date.parse(first) > 42 * 86_400_000) return null;
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status !== 'AUTHENTICATED') return null;
  const ctx = outcome.ctx;
  return withTenant(ctx, async (tx) => {
    const memberships = await tx.membership.findMany({
      where: { partnerCompanyId: ctx.partnerCompanyId, revokedAt: null, user: { disabledAt: null } },
      select: { userId: true, user: { select: { displayName: true } } },
    });
    const names = new Map(memberships.map(({ userId, user }) => [userId, user.displayName]));
    const rows = await tx.calendarEvent.findMany({
      where: {
        day: { gte: first, lte: last },
        OR: [{ ownerId: ctx.userId }, { shared: true, ownerId: { in: [...names.keys()] } }],
      },
      select: { id: true, ownerId: true, day: true, title: true, start: true, end: true, shared: true },
    });
    const privateFields = await tx.calendarEvent.findMany({
      where: { ownerId: ctx.userId, day: { gte: first, lte: last } },
      select: { id: true, meeting: true },
    });
    const meetings = new Map(privateFields.map(({ id, meeting }) => [id, meeting]));
    return rows.map(({ ownerId, ...event }) => ({
      ...event,
      own: ownerId === ctx.userId,
      ownerId,
      ownerName: names.get(ownerId) ?? '',
      meeting: meetings.get(event.id) ?? '',
    }));
  });
}

export async function saveCalendarEvent(input: unknown, creating: boolean) {
  const parsed = eventInput.safeParse(input);
  if (!parsed.success || typeof creating !== 'boolean') return false;
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status !== 'AUTHENTICATED' || outcome.ctx.role === 'VIEWER') return false;
  const ctx = outcome.ctx;
  const { id, ...data } = parsed.data;
  return withTenant(ctx, async (tx) => {
    if (creating) {
      const inserted = await tx.calendarEvent.createMany({
        data: { id, ...data, ownerId: ctx.userId, tenantId: ctx.tenantId },
        skipDuplicates: true,
      });
      return inserted.count === 1;
    }
    const updated = await tx.calendarEvent.updateMany({ where: { id, ownerId: ctx.userId }, data });
    return updated.count === 1;
  });
}

export async function removeCalendarEvent(id: string) {
  if (!z.uuid().safeParse(id).success) return false;
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status !== 'AUTHENTICATED' || outcome.ctx.role === 'VIEWER') return false;
  return withTenant(outcome.ctx, async (tx) => {
    const removed = await tx.calendarEvent.deleteMany({ where: { id, ownerId: outcome.ctx.userId } });
    return removed.count === 1;
  });
}
