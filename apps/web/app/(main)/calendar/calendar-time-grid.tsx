import { useEffect, useRef, useState } from 'react';
import { t } from '@ses/i18n';
import { Button, Card, cn } from '@ses/ui';
import { formatDay } from '../../../lib/calendar/calendar-date';
import type { CalendarEvent } from '../../../lib/calendar/calendar-event';
import { formatClock, layoutTimedEvents, MINUTES_PER_DAY } from '../../../lib/calendar/calendar-grid';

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
  readonly onDay: (date: string) => void;
  readonly onCreate: (date: string, time: number | null, end?: number) => void;
  readonly onReschedule: (event: CalendarEvent) => void;
  readonly onOpen: (event: CalendarEvent) => void;
};

export function CalendarTimeGrid({ days, today, eventsByDay, canEdit, onDay, onCreate, onReschedule, onOpen }: CalendarTimeGridProps) {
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

  useEffect(() => {
    if (scroll.current && morning.current) scroll.current.scrollTop = morning.current.offsetTop;
  }, []);

  return (
    <Card className="overflow-hidden">
      <div className="relative max-h-[70dvh] overflow-auto" ref={scroll}>
        <div className={cn('grid', days.length > 1 && 'min-w-xl')}
          style={{ gridTemplateColumns: `auto repeat(${days.length}, minmax(0, 1fr))` }}>
          <div className="sticky top-0 z-10 border-b border-border bg-bg p-2 text-cell text-fg-muted">
            {t('calendar.grid.zone')}
          </div>
          {days.map((date) => (
            <div key={date} className="sticky top-0 z-10 min-w-0 border-b border-s border-border bg-bg">
              <Button type="button" variant="ghost" className={cn('min-h-11 w-full', date === today && 'font-semibold text-brand')}
                aria-current={date === today ? 'date' : undefined}
                onClick={() => onDay(date)}>
                {formatDay(date)}
              </Button>
            </div>
          ))}
          <div className="border-b border-border p-2 text-cell text-fg-muted">{t('calendar.event.allDay')}</div>
          {days.map((date) => (
            <div key={date} className="min-h-11 min-w-0 border-b border-s border-border">
              {canEdit && (
                <Button type="button" variant="ghost" className="min-h-11 w-full"
                  aria-label={t('calendar.grid.slot').replace('{day}', formatDay(date)).replace('{time}', t('calendar.event.allDay'))}
                  onClick={() => onCreate(date, null)}>
                  +
                </Button>
              )}
              {eventsByDay.get(date)?.filter((event) => event.start === '').map((event) => (
                <Button key={event.id} type="button" variant="ghost"
                  className="min-h-11 w-full justify-start whitespace-normal text-left"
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
                        onPointerCancel={() => { drag.current = null; }}
                        onPointerUp={(event) => {
                          const origin = drag.current;
                          drag.current = null;
                          if (!origin || Math.abs(event.clientY - origin.clientY) < 8) return;
                          skipClick.current = true;
                          const last = slotAtPosition(event.currentTarget, start, event.clientY);
                          onCreate(origin.date, Math.min(origin.start, last), Math.max(origin.start, last) + 15);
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
              {date === today && now !== null && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 z-10 border-t border-danger"
                  style={{ top: `${now / MINUTES_PER_DAY * 100}%` }} />
              )}
              {layoutTimedEvents(eventsByDay.get(date) ?? []).map(({ event, start, end, lane, lanes }) => (
                <div key={event.id} className="absolute"
                  style={{ top: `${start / MINUTES_PER_DAY * 100}%`, height: `${(end - start) / MINUTES_PER_DAY * 100}%`,
                    insetInlineStart: `${lane / lanes * 100}%`, insetInlineEnd: `${(lanes - lane - 1) / lanes * 100}%` }}>
                  <Button type="button" variant="ghost"
                    className={cn('block h-full w-full overflow-hidden border-s-2 border-brand bg-bg-subtle px-1 text-start',
                      canEdit && 'cursor-grab touch-pan-y')}
                    onPointerDown={(pointer) => {
                      skipClick.current = false;
                      if (!canEdit || pointer.pointerType !== 'mouse' || pointer.button !== 0) return;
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
                    <span className="block truncate text-cell">{event.start} {event.title}</span>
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
