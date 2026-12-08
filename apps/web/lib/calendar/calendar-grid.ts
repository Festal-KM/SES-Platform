import type { CalendarEvent } from './calendar-event';

export const MINUTES_PER_DAY = 24 * 60;

export function formatClock(minutes: number) {
  const hours = Math.floor(minutes / 60);
  return `${String(hours).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function clockMinutes(clock: string) {
  const [hours = 0, minutes = 0] = clock.split(':').map(Number);
  return hours * 60 + minutes;
}

export function layoutTimedEvents(events: readonly CalendarEvent[]) {
  const sorted = events
    .filter((event) => event.start !== '' && event.end > event.start)
    .map((event) => ({ event, start: clockMinutes(event.start), end: clockMinutes(event.end) }))
    .sort((left, right) => left.start - right.start || right.end - left.end);
  const blocks: Array<(typeof sorted)[number] & { lane: number; lanes: number }> = [];
  let laneEnds: number[] = [];
  let groupStart = 0;
  let groupEnd = 0;

  function finishGroup() {
    for (const block of blocks.slice(groupStart)) block.lanes = laneEnds.length;
    groupStart = blocks.length;
    laneEnds = [];
  }

  for (const item of sorted) {
    if (item.start >= groupEnd) finishGroup();
    const available = laneEnds.findIndex((end) => end <= item.start);
    const lane = available === -1 ? laneEnds.length : available;
    laneEnds[lane] = item.end;
    groupEnd = Math.max(groupEnd, item.end);
    blocks.push({ ...item, lane, lanes: 1 });
  }
  finishGroup();
  return blocks;
}
