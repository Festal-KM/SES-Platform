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
  memo: z.string().max(4000).optional(),
  invitees: z.array(z.string().trim().min(1).max(254)).max(30).optional(),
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
      select: { userId: true, user: { select: { displayName: true, email: true } } },
    });
    const names = new Map(memberships.map(({ userId, user }) => [userId, user.displayName]));
    const rows = await tx.calendarEvent.findMany({
      where: {
        day: { gte: first, lte: last },
        OR: [{ ownerId: ctx.userId }, { ownerId: { in: [...names.keys()] }, OR: [{ shared: true }, { invitedUserIds: { has: ctx.userId } }] }],
      },
      select: { id: true, ownerId: true, day: true, title: true, start: true, end: true, shared: true },
    });
    const privateFields = await tx.calendarEvent.findMany({
      where: {
        day: { gte: first, lte: last },
        OR: [{ ownerId: ctx.userId }, { id: { in: rows.map(({ id }) => id) }, invitedUserIds: { has: ctx.userId } }],
      },
      select: { id: true, ownerId: true, meeting: true, invitedUserIds: true },
    });
    const ownMemos = await tx.calendarEvent.findMany({
      where: { ownerId: ctx.userId, id: { in: rows.filter(({ ownerId }) => ownerId === ctx.userId).map(({ id }) => id) } },
      select: { id: true, memo: true },
    });
    const memos = new Map(ownMemos.map(({ id, memo }) => [id, memo]));
    const fields = new Map(privateFields.map((event) => [event.id, event]));
    const emails = new Map(memberships.map(({ userId, user }) => [userId, user.email]));
    return rows.map(({ ownerId, ...event }) => {
      const own = ownerId === ctx.userId;
      const detail = fields.get(event.id);
      return {
        ...event,
        own,
        ownerId,
        ownerName: names.get(ownerId) ?? '',
        meeting: detail?.meeting ?? '',
        memo: memos.get(event.id) ?? '',
        invitees: own ? (detail?.invitedUserIds ?? []).flatMap((id) => {
          const email = emails.get(id);
          return email ? [email] : [];
        }) : [],
      };
    });
  });
}

export async function saveCalendarEvent(input: unknown, creating: boolean) {
  const parsed = eventInput.safeParse(input);
  if (!parsed.success || typeof creating !== 'boolean') return false;
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status !== 'AUTHENTICATED' || outcome.ctx.role === 'VIEWER') return false;
  const ctx = outcome.ctx;
  const { id, invitees, ...data } = parsed.data;
  return withTenant(ctx, async (tx) => {
    let invitedUserIds: string[] | undefined;
    if (invitees !== undefined) {
      const members = await tx.membership.findMany({
        where: { partnerCompanyId: ctx.partnerCompanyId, revokedAt: null, userId: { not: ctx.userId },
          user: { disabledAt: null } },
        select: { userId: true, user: { select: { displayName: true, email: true } } },
      });
      const resolved = new Set<string>();
      for (const invitee of invitees) {
        const key = invitee.toLocaleLowerCase('ja');
        const emailMatches = members.filter(({ user }) => user.email.toLocaleLowerCase('ja') === key);
        const matches = emailMatches.length > 0
          ? emailMatches
          : members.filter(({ user }) => user.displayName.toLocaleLowerCase('ja') === key);
        const match = matches[0];
        if (matches.length !== 1 || !match) return 'invalid-invitees' as const;
        resolved.add(match.userId);
      }
      invitedUserIds = [...resolved];
    }
    const values = invitedUserIds === undefined ? data : { ...data, invitedUserIds };
    if (creating) {
      const inserted = await tx.calendarEvent.createMany({
        data: { id, ...values, ownerId: ctx.userId, tenantId: ctx.tenantId },
        skipDuplicates: true,
      });
      return inserted.count === 1;
    }
    const updated = await tx.calendarEvent.updateMany({ where: { id, ownerId: ctx.userId }, data: values });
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
