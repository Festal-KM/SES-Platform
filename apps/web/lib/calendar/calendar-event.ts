import { z } from 'zod';
import type { RecurrenceRule } from './calendar-recurrence';

const time = z.iso.time({ precision: -1 });

const calendarEvent = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1).max(120),
  day: z.iso.date(),
  start: z.union([time, z.literal('')]),
  end: z.union([time, z.literal('')]),
  meeting: z.string().max(2048),
});

export type CalendarEvent = z.infer<typeof calendarEvent> & {
  readonly recurrence?: RecurrenceRule | null;
  readonly seriesDay?: string;
  readonly memo?: string;
  readonly invitees?: readonly string[];
  readonly own?: boolean;
  readonly shared?: boolean;
  readonly ownerId?: string;
  readonly ownerName?: string;
};

export function parseCalendarEvents(raw: string): CalendarEvent[] {
  try {
    const parsed = z.array(calendarEvent).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function meetingLink(input: string) {
  if (input.length > 2048) return null;
  try {
    const url = new URL(input);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    const isGoogleMeet = url.hostname === 'meet.google.com' && /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?$/i.test(url.pathname);
    const isTeams = ['teams.microsoft.com', 'teams.live.com', 'teams.cloud.microsoft'].includes(url.hostname)
      && (url.pathname.startsWith('/l/meetup-join/') || url.pathname.startsWith('/meet/'));
    return isGoogleMeet || isTeams ? url.href : null;
  } catch {
    return null;
  }
}
