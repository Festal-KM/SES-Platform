export type CalendarView = 'month' | 'week' | 'day';

const tokyoDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' });
const monthLabel = new Intl.DateTimeFormat('ja-JP', { timeZone: 'UTC', year: 'numeric', month: 'long' });
const dayLabel = new Intl.DateTimeFormat('ja-JP', { timeZone: 'UTC', month: 'numeric', day: 'numeric', weekday: 'short' });
const weekdayLabel = new Intl.DateTimeFormat('ja-JP', { timeZone: 'UTC', weekday: 'short' });

function asDate(day: string) {
  return new Date(`${day}T00:00:00Z`);
}

function asDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function todayInTokyo(now = new Date()) {
  return tokyoDate.format(now);
}

export function formatMonth(day: string) {
  return monthLabel.format(asDate(day));
}

export function formatDay(day: string) {
  return dayLabel.format(asDate(day));
}

export function formatWeekday(day: string) {
  return weekdayLabel.format(asDate(day));
}

export function moveDay(day: string, offset: number) {
  const date = asDate(day);
  date.setUTCDate(date.getUTCDate() + offset);
  return asDay(date);
}

export function movePeriod(day: string, view: CalendarView, direction: -1 | 1) {
  if (view === 'day') return moveDay(day, direction);
  if (view === 'week') return moveDay(day, direction * 7);
  const date = asDate(`${day.slice(0, 7)}-01`);
  date.setUTCMonth(date.getUTCMonth() + direction);
  return asDay(date);
}

export function visibleDays(day: string, view: CalendarView) {
  if (view === 'day') return [day];
  const start = view === 'month' ? `${day.slice(0, 7)}-01` : day;
  const weekStart = moveDay(start, -asDate(start).getUTCDay());
  const count = view === 'month' ? 42 : 7;
  return Array.from({ length: count }, (_, index) => moveDay(weekStart, index));
}
