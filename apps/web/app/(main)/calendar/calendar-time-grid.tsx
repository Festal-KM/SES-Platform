import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { t } from '@ses/i18n';
import { Button, Card, cn } from '@ses/ui';
import { formatDay, formatWeekday } from '../../../lib/calendar/calendar-date';
import type { CalendarEvent } from '../../../lib/calendar/calendar-event';
import { clockMinutes, formatClock, layoutTimedEvents, MINUTES_PER_DAY } from '../../../lib/calendar/calendar-grid';

const TOKYO_CLOCK = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Tokyo',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

type CalendarTimeGridProps = {
  readonly days: readonly string[];
  readonly today: string;
  readonly eventsByDay: ReadonlyMap<string, readonly CalendarEvent[]>;
  readonly canEdit: boolean;
  readonly draft: CalendarEvent | null;
  readonly onDay: (date: string) => void;
  readonly onCreate: (date: string, time: number | null, end?: number) => void;
  readonly onReschedule: (event: CalendarEvent) => void;
  readonly onOpen: (event: CalendarEvent) => void;
};

export function CalendarTimeGrid({ days, today, eventsByDay, canEdit, draft, onDay, onCreate, onReschedule, onOpen }: CalendarTimeGridProps) {
  const [selection, setSelection] = useState<{ date: string; start: number; end: number } | null>(null);
  const highlight = selection ?? (draft && draft.id === '' && draft.start !== '' ? {
    date: draft.day,
    start: clockMinutes(draft.start),
    end: clockMinutes(draft.end),
  } : null);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    function refreshClock() {
      const [hours = 0, minutes = 0] = TOKYO_CLOCK.format(new Date()).split(':').map(Number);
      setNow(hours * 60 + minutes);
    }
    refreshClock();
    const timer = window.setInterval(refreshClock, 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const scroll = useRef<HTMLDivElement>(null);
  const morning = useRef<HTMLDivElement>(null);
  const drag = useRef<{ date: string; start: number; clientY: number } | null>(null);
  const skipClick = useRef(false);
  const eventDrag = useRef<{ x: number; y: number; resize: boolean } | null>(null);

  function slotAtPosition(slot: HTMLButtonElement, hourStart: number, clientY: number) {
    const bounds = slot.getBoundingClientRect();
    const minutes = (clientY - bounds.top) / bounds.height * 60;
    return Math.min(MINUTES_PER_DAY - 15, Math.max(0, hourStart + Math.floor(minutes / 15) * 15));
  }

  function selectedRange(last: number) {
    const origin = drag.current;
    if (!origin) return null;
    return {
      date: origin.date,
      start: Math.min(origin.start, last),
      end: Math.min(MINUTES_PER_DAY - 1, Math.max(origin.start, last) + 15),
    };
  }

  function clearDrag() {
    drag.current = null;
    setSelection(null);
  }

  useLayoutEffect(() => {
    if (scroll.current && morning.current) scroll.current.scrollTop = morning.current.offsetTop;
  }, []);

  return (
    <Card className="overflow-hidden">
      <div className="relative max-h-[82dvh] overflow-auto" ref={scroll}>
        <div className={cn('grid', days.length > 1 && 'min-w-xl')}
          style={{ gridTemplateColumns: `auto repeat(${days.length}, minmax(0, 1fr))` }}>
          <div className="sticky top-0 z-10 border-b border-border bg-bg p-2 text-cell text-fg-muted">
            {t('calendar.grid.zone')}
          </div>
          {days.map((date) => (
            <div key={date} className="sticky top-0 z-10 min-w-0 border-b border-s border-border bg-bg">
              <Button type="button" variant="ghost" className="h-auto min-h-11 w-full flex-col gap-1 py-2"
                aria-label={formatDay(date)} aria-current={date === today ? 'date' : undefined}
                onClick={() => onDay(date)}>
                <span className="text-cell text-fg-muted">{formatWeekday(date)}</span>
                <span className={cn('px-2 py-1 text-title font-semibold',
                  date === today && 'rounded-sm bg-brand text-brand-fg')}>{Number(date.slice(-2))}</span>
              </Button>
            </div>
          ))}
          <div className="border-b border-border p-2 text-cell text-fg-muted">{t('calendar.event.allDay')}</div>
          {days.map((date) => (
            <div key={date} className="relative min-h-11 min-w-0 border-b border-s border-border xl:min-h-8">
              {canEdit && (
                <Button type="button" variant="ghost" className="absolute inset-0 h-full w-full"
                  aria-label={t('calendar.grid.slot').replace('{day}', formatDay(date)).replace('{time}', t('calendar.event.allDay'))}
                  onClick={() => onCreate(date, null)} />
              )}
              {eventsByDay.get(date)?.filter((event) => event.start === '').map((event) => (
                <Button key={event.id} type="button" variant={event.own === false ? 'ghost' : 'primary'}
                  className={cn('relative w-full justify-start whitespace-normal text-left',
                    event.own === false && 'bg-info-bg text-fg')}
                  onClick={() => onOpen(event)}>
                  {event.title}
                </Button>
              ))}
            </div>
          ))}
          <div>
            {HOURS.map((hour) => (
              <div key={hour} ref={hour === 8 ? morning : undefined}
                className="h-12 border-b border-border px-2 text-cell text-fg-muted">
                {formatClock(hour * 60)}
              </div>
            ))}
          </div>
          {days.map((date) => (
            <section key={date} aria-label={formatDay(date)} data-calendar-day={date} className="relative min-w-0 border-s border-border">
              {HOURS.map((hour) => {
                const start = hour * 60;
                return (
                  <div key={hour} className="h-12 border-b border-border">
                    {canEdit && (
                      <Button type="button" variant="ghost" className="h-full w-full"
                        aria-label={t('calendar.grid.slot').replace('{day}', formatDay(date)).replace('{time}', formatClock(start))}
                        onPointerDown={(event) => {
                          skipClick.current = false;
                          if (event.pointerType !== 'mouse' || event.button !== 0) return;
                          drag.current = { date, start: slotAtPosition(event.currentTarget, start, event.clientY), clientY: event.clientY };
                          event.currentTarget.setPointerCapture(event.pointerId);
                        }}
                        onPointerMove={(event) => {
                          const origin = drag.current;
                          if (!origin) return;
                          setSelection(Math.abs(event.clientY - origin.clientY) < 8
                            ? null
                            : selectedRange(slotAtPosition(event.currentTarget, start, event.clientY)));
                        }}
                        onPointerCancel={clearDrag}
                        onLostPointerCapture={clearDrag}
                        onPointerUp={(event) => {
                          const origin = drag.current;
                          const moved = origin && Math.abs(event.clientY - origin.clientY) >= 8;
                          const range = moved ? selectedRange(slotAtPosition(event.currentTarget, start, event.clientY)) : null;
                          clearDrag();
                          if (!range) return;
                          skipClick.current = true;
                          onCreate(range.date, range.start, range.end);
                        }}
                        onClick={(event) => {
                          if (skipClick.current && event.detail !== 0) {
                            skipClick.current = false;
                            return;
                          }
                          onCreate(date, event.detail === 0 ? start : slotAtPosition(event.currentTarget, start, event.clientY));
                        }} />
                    )}
                  </div>
                );
              })}
              {highlight?.date === date && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 z-10 overflow-hidden bg-brand/25 px-2 text-cell text-fg"
                  style={{ top: `${highlight.start / MINUTES_PER_DAY * 100}%`,
                    height: `${(highlight.end - highlight.start) / MINUTES_PER_DAY * 100}%` }}>
                  {formatClock(highlight.start)}–{formatClock(highlight.end)}
                </div>
              )}
              {date === today && now !== null && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t border-danger"
                  style={{ top: `${now / MINUTES_PER_DAY * 100}%` }} />
              )}
              {layoutTimedEvents(eventsByDay.get(date) ?? []).map(({ event, start, end, lane, lanes }) => (
                <div key={event.id} className="absolute"
                  style={{ top: `${start / MINUTES_PER_DAY * 100}%`, height: `${(end - start) / MINUTES_PER_DAY * 100}%`,
                    insetInlineStart: `${lane / lanes * 100}%`, insetInlineEnd: `${(lanes - lane - 1) / lanes * 100}%` }}>
                  <Button type="button" variant="ghost"
                    className={cn('flex h-full w-full flex-col items-start justify-start overflow-hidden px-1 pt-1 text-start',
                      event.own === false ? 'bg-info-bg text-fg' : 'bg-brand/10 text-fg',
                      canEdit && event.own !== false && !event.recurrence && 'cursor-grab touch-pan-y')}
                    onPointerDown={(pointer) => {
                      skipClick.current = false;
                      if (!canEdit || event.own === false || event.recurrence || pointer.pointerType !== 'mouse' || pointer.button !== 0) return;
                      const box = pointer.currentTarget.getBoundingClientRect();
                      eventDrag.current = { x: pointer.clientX, y: pointer.clientY, resize: box.height >= 24 && box.bottom - pointer.clientY <= 6 };
                      pointer.currentTarget.setPointerCapture(pointer.pointerId);
                    }}
                    onPointerCancel={() => { eventDrag.current = null; }}
                    onPointerUp={(pointer) => {
                      const origin = eventDrag.current;
                      eventDrag.current = null;
                      if (!origin || Math.hypot(pointer.clientX - origin.x, pointer.clientY - origin.y) < 8) return;
                      skipClick.current = true;
                      const column = document.elementFromPoint(pointer.clientX, pointer.clientY)?.closest<HTMLElement>('[data-calendar-day]');
                      const targetDay = column?.dataset.calendarDay;
                      if (!column || !targetDay || (origin.resize && targetDay !== date)) return;
                      const duration = end - start;
                      const pointerDelta = Math.round((pointer.clientY - origin.y) / column.getBoundingClientRect().height * MINUTES_PER_DAY / 15) * 15;
                      const nextStart = origin.resize ? start : Math.max(0, Math.min(MINUTES_PER_DAY - 1 - duration, start + pointerDelta));
                      const nextEnd = origin.resize
                        ? Math.max(start + 1, Math.min(MINUTES_PER_DAY - 1, end + pointerDelta))
                        : nextStart + duration;
                      if (targetDay !== date || nextStart !== start || nextEnd !== end) {
                        onReschedule({ ...event, day: targetDay, start: formatClock(nextStart), end: formatClock(nextEnd) });
                      }
                    }}
                    aria-label={`${event.start}–${event.end} ${event.title}`}
                    onClick={(click) => {
                      if (skipClick.current && click.detail !== 0) {
                        skipClick.current = false;
                        return;
                      }
                      onOpen(event);
                    }}>
                    <span className="block w-full truncate text-cell">{event.start} {event.title}</span>
                  </Button>
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
    </Card>
  );
}
