import { z } from 'zod';
import { moveDay } from './calendar-date';

export const recurrenceUnits = ['day', 'week', 'month', 'year'] as const;

export const recurrenceRule = z.object({
  unit: z.enum(recurrenceUnits),
  interval: z.number().int().min(1).max(99),
  weekdays: z.array(z.number().int().min(0).max(6)).max(7),
  end: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('never') }),
    z.object({ kind: z.literal('date'), day: z.iso.date() }),
    z.object({ kind: z.literal('count'), count: z.number().int().min(1).max(730) }),
  ]),
}).refine((rule) => rule.unit !== 'week' || rule.weekdays.length > 0);

export type RecurrenceRule = z.infer<typeof recurrenceRule>;

export function parseRecurrence(value: string): RecurrenceRule | null {
  if (!value) return null;
  try {
    const parsed = recurrenceRule.safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

const DAY_MS = 86_400_000;

function dateAtDay(day: string) {
  return new Date(`${day}T00:00:00Z`);
}

/** 月内の第何曜日で繰り返すかを、元の予定日から求める。 */
function monthlyOccurrence(anchor: Date, monthOffset: number) {
  const date = new Date(anchor);
  const ordinal = Math.floor((anchor.getUTCDate() - 1) / 7);
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + monthOffset);
  const month = date.getUTCMonth();
  const offset = (anchor.getUTCDay() - date.getUTCDay() + 7) % 7;
  date.setUTCDate(1 + offset + ordinal * 7);
  return date.getUTCMonth() === month ? date : null;
}

function daysInPeriod(day: string, anchor: Date, rule: RecurrenceRule, index: number): string[] {
  const step = index * rule.interval;
  if (rule.unit === 'day') return [moveDay(day, step)];
  if (rule.unit === 'week') {
    return [...new Set(rule.weekdays)].sort((a, b) => a - b)
      .map((weekday) => moveDay(day, step * 7 + weekday - anchor.getUTCDay()));
  }
  if (rule.unit === 'month') {
    const date = monthlyOccurrence(anchor, step);
    return date ? [date.toISOString().slice(0, 10)] : [];
  }
  const date = new Date(anchor);
  date.setUTCFullYear(anchor.getUTCFullYear() + step);
  return date.getUTCMonth() === anchor.getUTCMonth() ? [date.toISOString().slice(0, 10)] : [];
}

export function occurrenceDays(day: string, rule: RecurrenceRule | null, first: string, last: string): string[] {
  if (!rule) return day >= first && day <= last ? [day] : [];
  const cutoff = rule.end.kind === 'date' && rule.end.day < last ? rule.end.day : last;
  if (cutoff < first || cutoff < day) return [];
  const anchor = dateAtDay(day);
  const periodDistance = (end: string) => {
    const date = dateAtDay(end);
    const year = date.getUTCFullYear() - anchor.getUTCFullYear();
    if (rule.unit === 'year') return year;
    if (rule.unit === 'month') return year * 12 + date.getUTCMonth() - anchor.getUTCMonth();
    const days = (date.getTime() - anchor.getTime()) / DAY_MS;
    return rule.unit === 'week' ? Math.floor((days + anchor.getUTCDay()) / 7) : days;
  };
  const from = rule.end.kind === 'count' ? 0 : Math.max(0, Math.floor(periodDistance(first) / rule.interval));
  const until = Math.floor(periodDistance(cutoff) / rule.interval);
  let count = 0;
  const limit = rule.end.kind === 'count' ? rule.end.count : Infinity;
  const result: string[] = [];
  for (let index = from; index <= until && count < limit; index++) {
    for (const current of daysInPeriod(day, anchor, rule, index)) {
      if (current < day || current > cutoff || count >= limit) continue;
      count++;
      if (current >= first) result.push(current);
    }
  }
  return result;
}
