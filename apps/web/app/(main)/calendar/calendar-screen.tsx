'use client';

import { useCallback, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { t } from '@ses/i18n';
import { Button, Card, Checkbox, Input, Select, cn } from '@ses/ui';
import { Dialog } from '@ses/ui/client';
import { formatDay, formatMonth, formatWeekday, movePeriod, visibleDays, type CalendarView } from '../../../lib/calendar/calendar-date';
import { meetingLink, parseCalendarEvents, type CalendarEvent } from '../../../lib/calendar/calendar-event';

type CalendarScreenProps = {
  readonly today: string;
  readonly storageKey: string;
  readonly canEdit: boolean;
};

const VIEW_LABELS = {
  month: 'calendar.view.month',
  week: 'calendar.view.week',
  day: 'calendar.view.day',
} as const;

const STORAGE_CHANGE = 'ses:calendar-preview-change';
const getServerSnapshot = () => null;

function subscribe(onChange: () => void) {
  window.addEventListener(STORAGE_CHANGE, onChange);
  return () => window.removeEventListener(STORAGE_CHANGE, onChange);
}

function eventTime(event: CalendarEvent) {
  return event.start === '' ? t('calendar.event.allDay') : t('calendar.event.range').replace('{start}', event.start).replace('{end}', event.end);
}

export function CalendarScreen({ today, storageKey, canEdit }: CalendarScreenProps) {
  const [view, setView] = useState<CalendarView>('month');
  const [day, setDay] = useState(today);
  const [draft, setDraft] = useState<CalendarEvent | null>(null);
  const [allDay, setAllDay] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const getSnapshot = useCallback(() => {
    try {
      return sessionStorage.getItem(storageKey) ?? '[]';
    } catch {
      return null;
    }
  }, [storageKey]);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const events = parseCalendarEvents(snapshot ?? '[]').sort(
    (left, right) => left.start.localeCompare(right.start) || left.title.localeCompare(right.title, 'ja'),
  );
  const eventsByDay = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    const existing = eventsByDay.get(event.day);
    if (existing) existing.push(event);
    else eventsByDay.set(event.day, [event]);
  }

  const days = visibleDays(day, view);
  const first = days[0] ?? day;
  const last = days.at(-1) ?? day;
  const heading = view === 'month'
    ? formatMonth(day)
    : view === 'week'
      ? t('calendar.view.range').replace('{start}', formatDay(first)).replace('{end}', formatDay(last))
      : formatDay(day);

  function openEvent(next: CalendarEvent) {
    setError(null);
    setDraft(next);
    setAllDay(next.start === '');
    // 既にフォームが開いている場合も、入力開始位置を同じにする。
    requestAnimationFrame(() => titleInput.current?.focus());
  }

  function newEvent(date: string) {
    openEvent({ id: '', title: '', day: date, start: '09:00', end: '10:00', meeting: '' });
  }

  function writeEvent(id: string, next: CalendarEvent | null) {
    if (!canEdit) return false;
    try {
      const latest = parseCalendarEvents(sessionStorage.getItem(storageKey) ?? '[]');
      const updated = latest.filter((event) => event.id !== id);
      if (next) updated.push(next);
      sessionStorage.setItem(storageKey, JSON.stringify(updated));
      window.dispatchEvent(new Event(STORAGE_CHANGE));
      return true;
    } catch {
      setError(t('calendar.error.storage'));
      return false;
    }
  }

  function submitEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    const form = new FormData(event.currentTarget);
    const title = String(form.get('title') ?? '').trim();
    const date = String(form.get('day') ?? '');
    const start = allDay ? '' : String(form.get('start') ?? '');
    const end = allDay ? '' : String(form.get('end') ?? '');
    const meeting = String(form.get('meeting') ?? '').trim();
    const url = meetingLink(meeting);

    if (!title) {
      setError(t('calendar.error.title'));
      return;
    }
    if (!allDay && start >= end) {
      setError(t('calendar.error.time'));
      return;
    }
    if (meeting && !url) {
      setError(t('calendar.error.meeting'));
      return;
    }

    const id = draft.id || crypto.randomUUID();
    if (writeEvent(id, { id, title, day: date, start, end, meeting: url ?? '' })) {
      setDraft(null);
      setError(null);
      setDay(date);
    }
  }

  function deleteEvent() {
    setConfirmDelete(false);
    if (draft && writeEvent(draft.id, null)) {
      setDraft(null);
      setError(null);
    }
  }

  return (
    <section aria-label={t('calendar.title')} className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" className="min-h-11" onClick={() => setDay(today)}>{t('calendar.today')}</Button>
          <Button type="button" variant="ghost" className="min-h-11" onClick={() => setDay(movePeriod(day, view, -1))}>{t('calendar.previous')}</Button>
          <Button type="button" variant="ghost" className="min-h-11" onClick={() => setDay(movePeriod(day, view, 1))}>{t('calendar.next')}</Button>
          <h2 className="text-title font-semibold text-fg" aria-live="polite">{heading}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label={t('calendar.view.label')}
            className="min-h-11 w-auto"
            value={view}
            onChange={(event) => {
              const next = event.target.value;
              if (next === 'month' || next === 'week' || next === 'day') setView(next);
            }}
          >
            {Object.entries(VIEW_LABELS).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
          </Select>
          {canEdit && !draft && <Button type="button" className="min-h-11" onClick={() => newEvent(day)}>{t('calendar.new')}</Button>}
        </div>
      </div>

      <p className="text-cell text-fg-muted">{t('calendar.preview.storage')}</p>
      {draft && (
        <Card key={draft.id || draft.day} className="p-4">
          <form method="post" className="flex flex-col gap-3" onSubmit={submitEvent}>
            <h3 className="text-row font-semibold text-fg">{t(draft.id ? 'calendar.edit' : 'calendar.new')}</h3>
            <label className="flex flex-col gap-1 text-cell text-fg">
              {t('calendar.event.title')}
              <Input ref={titleInput} name="title" required maxLength={120} defaultValue={draft.title} />
            </label>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 text-cell text-fg">
                {t('calendar.event.date')}
                <Input name="day" type="date" min="1900-01-01" max="9999-12-31" required defaultValue={draft.day} />
              </label>
              {!allDay && (
                <>
                  <label className="flex flex-col gap-1 text-cell text-fg">
                    {t('calendar.event.start')}
                    <Input name="start" type="time" required defaultValue={draft.start || '09:00'} />
                  </label>
                  <label className="flex flex-col gap-1 text-cell text-fg">
                    {t('calendar.event.end')}
                    <Input name="end" type="time" required defaultValue={draft.end || '10:00'} />
                  </label>
                </>
              )}
              <label className="flex min-h-11 items-center gap-2 text-cell text-fg">
                <Checkbox checked={allDay} onChange={(event) => setAllDay(event.target.checked)} />
                {t('calendar.event.allDay')}
              </label>
            </div>
            <label className="flex flex-col gap-1 text-cell text-fg">
              {t('calendar.event.meeting')}
              <Input name="meeting" type="url" maxLength={2048} defaultValue={draft.meeting} aria-describedby="calendar-meeting-hint" />
            </label>
            <p id="calendar-meeting-hint" className="text-cell text-fg-muted">
              {t('calendar.event.meetingHint')} {t('calendar.preview.meeting')}
            </p>
            {error && <p className="text-cell text-danger" role="alert">{error}</p>}
            <div className="flex flex-wrap items-center justify-end gap-2">
              {draft.id && <Button type="button" variant="ghost" className="min-h-11" onClick={() => setConfirmDelete(true)}>{t('calendar.delete')}</Button>}
              <Button type="button" variant="secondary" className="min-h-11" onClick={() => { setDraft(null); setError(null); }}>{t('calendar.cancel')}</Button>
              <Button type="submit" className="min-h-11">{t('calendar.save')}</Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="overflow-x-auto">
        <div className={cn('grid', view === 'day' ? 'grid-cols-1' : 'min-w-xl grid-cols-7')}>
          {view === 'month' && days.slice(0, 7).map((date) => (
            <div key={date} className="border-b border-border bg-bg-subtle px-3 py-2 text-cell text-fg-muted">
              {formatWeekday(date)}
            </div>
          ))}
          {days.map((date) => {
            const daily = eventsByDay.get(date) ?? [];
            const outsideMonth = view === 'month' && date.slice(0, 7) !== day.slice(0, 7);
            return (
              <section
                key={date}
                aria-label={formatDay(date)}
                className={cn(
                  'min-w-0 border-b border-border px-2 py-1',
                  view !== 'day' && 'min-h-24 border-e',
                  outsideMonth && 'bg-bg-subtle',
                )}
              >
                <Button
                  type="button"
                  variant="ghost"
                  className={cn('min-h-11 min-w-11 px-2', date === today && 'font-semibold text-brand')}
                  aria-label={formatDay(date)}
                  aria-current={date === today ? 'date' : undefined}
                  onClick={() => { setDay(date); setView('day'); }}
                >
                  {view === 'month' ? Number(date.slice(-2)) : formatDay(date)}
                </Button>
                {view === 'day' && daily.length === 0 && <p className="p-3 text-cell text-fg-muted">{t('calendar.event.empty')}</p>}
                {daily.length > 0 && (
                  <ul className="flex flex-col gap-1">
                    {daily.map((item) => {
                      const url = meetingLink(item.meeting);
                      return (
                        <li key={item.id} className="border-s-2 border-brand bg-bg-subtle">
                          {canEdit ? (
                            <Button
                              type="button"
                              variant="ghost"
                              className="h-auto min-h-11 w-full flex-wrap justify-start gap-1 px-2 text-left whitespace-normal"
                              onClick={() => openEvent(item)}
                            >
                              <span className="text-cell text-fg-muted">{eventTime(item)}</span>
                              <span className="min-w-0 wrap-anywhere">{item.title}</span>
                            </Button>
                          ) : (
                            <p className="px-2 py-1 text-cell wrap-anywhere">{eventTime(item)} {item.title}</p>
                          )}
                          {view !== 'month' && url && (
                            <a className="inline-flex min-h-11 items-center px-2 text-cell text-brand underline" href={url} target="_blank" rel="noreferrer">
                              {t('calendar.event.join')}
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </Card>
      <Dialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t('calendar.delete.title')}
        body={t('calendar.delete.description')}
        cancelLabel={t('calendar.cancel')}
        confirm={<Button type="button" onClick={deleteEvent}>{t('calendar.delete')}</Button>}
      />
    </section>
  );
}
