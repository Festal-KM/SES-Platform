'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { t } from '@ses/i18n';
import Link from 'next/link';
import { Button, Card, Checkbox, IconButton, Input, Select, Textarea, cn } from '@ses/ui';
import { Dialog } from '@ses/ui/client';
import { formatDay, formatMonth, formatWeekday, movePeriod, visibleDays, type CalendarView } from '../../../lib/calendar/calendar-date';
import { formatClock, MINUTES_PER_DAY } from '../../../lib/calendar/calendar-grid';
import type { loadCalendarEvents, removeCalendarEvent, saveCalendarEvent, searchCalendarGuests } from './calendar-actions';
import { CalendarGuests } from './calendar-guests';
import { CalendarRepeat } from './calendar-repeat';
import { parseRecurrence } from '../../../lib/calendar/calendar-recurrence';
import { CalendarMini } from './calendar-mini';
import { CalendarTimeGrid } from './calendar-time-grid';
import { meetingLink, parseCalendarEvents, type CalendarEvent } from '../../../lib/calendar/calendar-event';

type CalendarScreenProps = {
  readonly heading: ReactNode;
  readonly searchGuestsAction: typeof searchCalendarGuests;
  readonly loadEventsAction: typeof loadCalendarEvents;
  readonly saveEventAction: typeof saveCalendarEvent;
  readonly removeEventAction: typeof removeCalendarEvent;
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

export function CalendarScreen({ today, storageKey, canEdit, heading: pageHeading, loadEventsAction, saveEventAction, removeEventAction, searchGuestsAction }: CalendarScreenProps) {
  const [serverEvents, setServerEvents] = useState<CalendarEvent[]>([]);
  const [hiddenOwners, setHiddenOwners] = useState<ReadonlySet<string>>(new Set());
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState('');
  const [loadError, setLoadError] = useState('');
  const saving = useRef(false);
  const [view, setView] = useState<CalendarView>('week');
  const [day, setDay] = useState(today);
  const [miniOpen, setMiniOpen] = useState(false);
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  const [draftDate, setDraftDate] = useState(today);
  const [draft, setDraft] = useState<CalendarEvent | null>(null);
  const [allDay, setAllDay] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CalendarEvent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [panelAnchor, setPanelAnchor] = useState<{ left: number; top: number } | null>(null);
  const gridRegion = useRef<HTMLDivElement>(null);
  const slotAnchor = useRef<HTMLElement | null>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const getSnapshot = useCallback(() => {
    try {
      return sessionStorage.getItem(storageKey) ?? '[]';
    } catch {
      return null;
    }
  }, [storageKey]);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const days = visibleDays(day, view);
  const first = days[0] ?? day;
  const last = days.at(-1) ?? day;
  const rangeKey = `${first}:${last}:${revision}`;
  useEffect(() => {
    let active = true;
    void loadEventsAction(first, last).then((result) => {
      if (!active) return;
      if (result === null) {
        setLoadError(rangeKey);
        return;
      }
      setServerEvents(result);
      setLoaded(rangeKey);
      setLoadError('');
    }).catch(() => { if (active) setLoadError(rangeKey); });
    return () => { active = false; };
  }, [first, last, rangeKey, loadEventsAction]);

  const loadingMessage = loaded !== rangeKey
    ? t(loadError === rangeKey ? 'calendar.team.loadError' : 'calendar.team.loading')
    : '';
  const visibleServer = loaded.startsWith(`${first}:${last}:`) ? serverEvents : [];
  const serverIds = new Set(visibleServer.map(({ id }) => id));
  const local = parseCalendarEvents(snapshot ?? '[]').filter(({ id }) => !serverIds.has(id));
  const teammates = new Map(visibleServer.flatMap((event) =>
    event.own === false && event.ownerId ? [[event.ownerId, event.ownerName ?? ''] as const] : []));
  const events = [...visibleServer, ...local]
    .filter(({ ownerId }) => !ownerId || !hiddenOwners.has(ownerId))
    .sort((left, right) => left.start.localeCompare(right.start) || left.title.localeCompare(right.title, 'ja'));
  const eventsByDay = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    const existing = eventsByDay.get(event.day);
    if (existing) existing.push(event);
    else eventsByDay.set(event.day, [event]);
  }

  const heading = view === 'month'
    ? formatMonth(day)
    : view === 'week'
      ? t('calendar.view.range').replace('{start}', formatDay(first)).replace('{end}', formatDay(last))
      : formatDay(day);

  function locatePanel() {
    const target = slotAnchor.current;
    slotAnchor.current = null;
    const region = gridRegion.current;
    if (!target || !region) {
      setPanelAnchor(null);
      return;
    }
    const bounds = region.getBoundingClientRect();
    const button = target.getBoundingClientRect();
    const panelWidth = 384;
    const panelHeight = 420;
    const maxTop = Math.min(bounds.height, window.innerHeight - bounds.top) - panelHeight;
    const left = button.right - bounds.left + panelWidth <= bounds.width
      ? button.right - bounds.left
      : button.left - bounds.left - panelWidth;
    setPanelAnchor({
      left: Math.max(0, Math.min(bounds.width - panelWidth, left)),
      top: Math.max(0, Math.min(maxTop, button.top - bounds.top)),
    });
  }

  function openEvent(next: CalendarEvent) {
    setError(null);
    setSelected(null);
    const date = next.recurrence ? next.seriesDay ?? next.day : next.day;
    setDraft({ ...next, day: date });
    setDraftDate(date);
    setAllDay(next.start === '');
    // 既にフォームが開いている場合も、入力開始位置を同じにする。
    requestAnimationFrame(() => titleInput.current?.focus({ preventScroll: true }));
  }

  function newEvent(date: string, time: number | null = 9 * 60, until?: number) {
    locatePanel();
    const start = time === null ? '' : formatClock(time);
    const end = time === null ? '' : formatClock(Math.min(until ?? time + 60, MINUTES_PER_DAY - 1));
    openEvent({ id: '', title: '', day: date, start, end, meeting: '' });
  }

  function showDay(date: string) {
    setDay(date);
    setView('day');
  }

  function showEvent(next: CalendarEvent) {
    locatePanel();
    setError(null);
    setDraft(null);
    setSelected(next);
  }

  const selectedMeeting = selected && meetingLink(selected.meeting);
  const [meetingHintBefore, meetingHintAfter] = t('calendar.event.meetingUnavailable').split('{link}');

  async function writeEvent(id: string, next: CalendarEvent | null) {
    if (!canEdit || next?.own === false || saving.current) return false;
    saving.current = true;
    try {
      const legacy = local.some((item) => item.id === id);
      const success = next
        ? await saveEventAction({ ...next, shared: next.shared ?? false }, legacy || !serverIds.has(id))
        : legacy || await removeEventAction(id);
      if (success === 'invalid-invitees') {
        setError(t('calendar.error.invitees'));
        return false;
      }
      if (!success) {
        setError(t('calendar.error.storage'));
        return false;
      }
      if (legacy) {
        const records = parseCalendarEvents(sessionStorage.getItem(storageKey) ?? '[]');
        sessionStorage.setItem(storageKey, JSON.stringify(records.filter((item) => item.id !== id)));
        window.dispatchEvent(new Event(STORAGE_CHANGE));
      }
      setRevision((current) => current + 1);
      return true;
    } catch {
      setError(t('calendar.error.storage'));
      return false;
    } finally {
      saving.current = false;
    }
  }

  async function submitEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    const form = new FormData(event.currentTarget);
    const title = String(form.get('title') ?? '').trim();
    const date = String(form.get('day') ?? '');
    const start = allDay ? '' : String(form.get('start') ?? '');
    const end = allDay ? '' : String(form.get('end') ?? '');
    const meeting = draft.meeting;
    const memo = String(form.get('memo') ?? '');
    const invitees = form.getAll('invitees').map(String);
    const recurrenceText = String(form.get('recurrence') ?? '');
    const recurrence = parseRecurrence(recurrenceText);
    if (recurrenceText && (!recurrence || (recurrence.end.kind === 'date' && recurrence.end.day < date))) {
      setError(t('calendar.repeat.error'));
      return;
    }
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
    if (await writeEvent(id, { id, title, day: date, start, end, meeting: url ?? '', memo, invitees, recurrence, shared: form.has('shared') })) {
      setDraft(null);
      setError(null);
      setDay(date);
    }
  }

  async function deleteEvent() {
    const target = deleteTarget;
    setDeleteTarget(null);
    if (target && canEdit && target.own !== false && await writeEvent(target.id, null)) {
      setDraft(null);
      setSelected(null);
      setError(null);
    }
  }

  return (
    <section aria-label={t('calendar.title')} className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="contents [&_[data-testid=app-page-heading]]:contents [&_[data-testid=app-page-breadcrumb]]:basis-full xl:[&_[data-testid=app-page-heading]>div]:w-64">
          {pageHeading}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" className="min-h-11" onClick={() => setDay(today)}>{t('calendar.today')}</Button>
          <div className="flex items-center">
            <Button type="button" variant="ghost" className="min-h-11 min-w-11 px-2 text-title"
              aria-label={t('calendar.previous')} title={t('calendar.previous')}
              onClick={() => setDay(movePeriod(day, view, -1))}><span aria-hidden="true">‹</span></Button>
            <Button type="button" variant="ghost" className="min-h-11 min-w-11 px-2 text-title"
              aria-label={t('calendar.next')} title={t('calendar.next')}
              onClick={() => setDay(movePeriod(day, view, 1))}><span aria-hidden="true">›</span></Button>
          </div>
          <h2 className="text-title font-semibold text-fg">
            <span aria-hidden="true">{formatMonth(day)}</span>
            <span className="sr-only" aria-live="polite">{heading}</span>
          </h2>
          <span role="status" title={loadingMessage || undefined}
            className="h-5 w-24 shrink-0 truncate text-cell text-fg-muted sm:w-36">
            {loadingMessage}
          </span>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" className="min-h-11 xl:hidden"
            aria-expanded={miniOpen} aria-controls="calendar-mini" onClick={() => setMiniOpen(!miniOpen)}>
            {t('calendar.grid.jump')}
          </Button>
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
          {canEdit && !miniOpen && <Button type="button" className="min-h-11 xl:hidden" onClick={() => { slotAnchor.current = null; newEvent(day); }}>{t('calendar.new')}</Button>}
        </div>
      </div>

      {error && !draft && <p className="text-cell text-danger" role="alert">{error}</p>}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-start">
        <aside id="calendar-mini" className={cn('shrink-0 xl:flex xl:w-64 xl:flex-col xl:gap-2', !miniOpen && 'hidden')}>
          {canEdit && <Button type="button" className="min-h-11 self-start" onClick={() => { slotAnchor.current = null; newEvent(day); }}>{t('calendar.new')}</Button>}
          <CalendarMini key={day.slice(0, 7)} day={day} today={today}
            visible={view === 'month' ? [day] : days}
            onSelect={(date) => { setDay(date); setMiniOpen(false); }} />
          <div className="flex flex-col gap-1 p-2">
            <h3 className="text-row font-semibold text-fg">{t('calendar.team.title')}</h3>
            {loaded === rangeKey && teammates.size === 0 && <p className="text-cell text-fg-muted">{t('calendar.team.empty')}</p>}
            {[...teammates].map(([id, name]) => (
              <label key={id} className="flex min-h-11 items-center gap-2 text-cell">
                <Checkbox checked={!hiddenOwners.has(id)} onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  setHiddenOwners((previous) => {
                    const updated = new Set(previous);
                    if (checked) updated.delete(id);
                    else updated.add(id);
                    return updated;
                  });
                }} />
                {name}
              </label>
            ))}
          </div>
        </aside>
        <div className="relative flex min-w-0 flex-1 flex-col gap-3">
          {(selected || draft) && (
            <div className={cn('lg:absolute lg:z-20 lg:w-96 lg:max-h-[72dvh] lg:overflow-auto', panelAnchor
              ? 'lg:left-[var(--calendar-panel-left)] lg:top-[var(--calendar-panel-top)]'
              : 'lg:end-3 lg:top-3')}
              style={panelAnchor ? { '--calendar-panel-left': `${panelAnchor.left}px`, '--calendar-panel-top': `${panelAnchor.top}px` } as React.CSSProperties : undefined}>
              {selected && (
                <Card className="flex flex-col gap-2 p-4" aria-label={t('calendar.grid.details')}>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="min-w-0 break-words pt-2 text-row font-semibold text-fg">{selected.title}</h3>
                    <IconButton type="button" variant="ghost" className="min-h-11 min-w-11"
                      icon={<span aria-hidden="true">×</span>} aria-label={t('calendar.grid.close')}
                      onClick={() => setSelected(null)} />
                  </div>
                  <p className="text-cell text-fg-muted">{formatDay(selected.day)} · {eventTime(selected)}</p>
                  {selected.own === false && <p className="text-cell text-fg-muted">{selected.ownerName}</p>}
                  {selected.memo && <p className="whitespace-pre-wrap break-words text-body text-fg">{selected.memo}</p>}
                  {selectedMeeting && (
                    <a className="inline-flex min-h-11 items-center text-cell text-brand underline"
                      href={selectedMeeting} target="_blank" rel="noreferrer">{t('calendar.event.join')}</a>
                  )}
                  {canEdit && selected.own !== false && (
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" className="min-h-11" onClick={() => openEvent(selected)}>{t('calendar.edit')}</Button>
                      <Button type="button" variant="ghost" className="min-h-11 text-danger"
                        onClick={() => setDeleteTarget(selected)}>{t('calendar.delete')}</Button>
                    </div>
                  )}
                </Card>
              )}
              {draft && (
                <Card key={`${draft.id}:${draft.day}:${draft.start}`} className="p-4">
                  <form method="post" className="flex flex-col gap-3" onSubmit={submitEvent}>
                    <h3 className="text-row font-semibold text-fg">{t(draft.id ? 'calendar.edit' : 'calendar.new')}</h3>
                    <label className="flex flex-col gap-1 text-cell text-fg">
                      {t('calendar.event.title')}
                      <Input ref={titleInput} name="title" required maxLength={120} defaultValue={draft.title} />
                    </label>
                    <div className="flex flex-wrap items-end gap-3">
                      <label className="flex flex-col gap-1 text-cell text-fg">
                        {t('calendar.event.date')}
                        <Input name="day" type="date" min="1900-01-01" max="9999-12-31" required defaultValue={draft.day}
                          onChange={(event) => {
                            if (event.currentTarget.validity.valid && event.currentTarget.value) setDraftDate(event.currentTarget.value);
                          }} />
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
                    <CalendarRepeat day={draftDate} initial={draft.recurrence} />
                    {draft.recurrence && <p className="text-cell text-fg-muted">{t('calendar.repeat.series')}</p>}
                    <div className="flex flex-col gap-2">
                      <Button type="button" variant="secondary" className="min-h-11 self-start"
                        aria-describedby="calendar-meeting-hint" disabled>
                        {t('calendar.event.meetingConfigure')}
                      </Button>
                      <p id="calendar-meeting-hint" className="text-cell text-fg-muted">
                        {meetingHintBefore}
                        <Link href="/settings/account#calendar-connections" className="text-brand underline">
                          {t('calendar.event.meetingSettingsLink')}
                        </Link>
                        {meetingHintAfter}
                      </p>
                      {draft.meeting && <p className="break-all text-cell text-fg-muted">{draft.meeting}</p>}
                    </div>
                    <label className="flex flex-col gap-1 text-cell text-fg">
                      {t('calendar.event.memo')}
                      <Textarea name="memo" rows={3} maxLength={4000} defaultValue={draft.memo}
                        aria-describedby="calendar-memo-hint" />
                    </label>
                    <p id="calendar-memo-hint" className="text-cell text-fg-muted">{t('calendar.event.memoPrivate')}</p>
                    <CalendarGuests initialEmails={draft.invitees ?? []} searchGuestsAction={searchGuestsAction} />
                    <label className="flex min-h-11 items-center gap-2 text-cell text-fg">
                      <Checkbox name="shared" defaultChecked={draft.shared ?? false} />
                      {t('calendar.team.share')}
                    </label>
                    {error && <p className="text-cell text-danger" role="alert">{error}</p>}
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {draft.id && <Button type="button" variant="ghost" className="min-h-11" onClick={() => setDeleteTarget(draft)}>{t('calendar.delete')}</Button>}
                      <Button type="button" variant="secondary" className="min-h-11" onClick={() => { setDraft(null); setError(null); }}>{t('calendar.cancel')}</Button>
                      <Button type="submit" className="min-h-11">{t('calendar.save')}</Button>
                    </div>
                  </form>
                </Card>
              )}

            </div>
          )}
          <div ref={gridRegion}
            onPointerDownCapture={(event) => {
              slotAnchor.current = event.target instanceof HTMLElement ? event.target.closest('button') : null;
            }}
            onClickCapture={(event) => {
              if (event.detail === 0 && event.target instanceof HTMLElement) slotAnchor.current = event.target.closest('button');
            }}>
          {view === 'month' ? (
            <Card className="overflow-x-auto">
              <div className="grid min-w-xl grid-cols-7">
                {days.slice(0, 7).map((date) => (
                  <div key={date} className="border-b border-border bg-bg-subtle px-3 py-2 text-cell text-fg-muted">
                    {formatWeekday(date)}
                  </div>
                ))}
                {days.map((date) => (
                  <section key={date} aria-label={formatDay(date)}
                    className={cn('relative min-h-24 min-w-0 border-b border-e border-border px-2 py-1',
                      date.slice(0, 7) !== day.slice(0, 7) && 'bg-bg-subtle')}>
                    {canEdit && (
                      <Button type="button" variant="ghost" className="absolute inset-0 h-full w-full"
                        aria-label={t('calendar.grid.slot').replace('{day}', formatDay(date)).replace('{time}', t('calendar.event.allDay'))}
                        onClick={() => newEvent(date, null)} />
                    )}
                    <Button type="button" variant="ghost"
                      className={cn('relative min-h-11 min-w-11 px-2', date === today && 'font-semibold text-brand')}
                      aria-label={formatDay(date)} aria-current={date === today ? 'date' : undefined}
                      onClick={() => showDay(date)}>
                      {Number(date.slice(-2))}
                    </Button>
                    {eventsByDay.get(date)?.map((item) => (
                      <Button key={item.id} type="button" variant="ghost"
                        className="relative h-auto min-h-11 w-full flex-wrap justify-start gap-1 border-s-2 border-brand bg-bg-subtle px-2 text-left whitespace-normal"
                        onClick={() => showEvent(item)}>
                        <span className="text-cell text-fg-muted">{eventTime(item)}</span>
                        <span className="min-w-0 wrap-anywhere">{item.title}</span>
                      </Button>
                    ))}
                  </section>
                ))}
              </div>
            </Card>
          ) : (
            <CalendarTimeGrid days={days} today={today} eventsByDay={eventsByDay}
              canEdit={canEdit} draft={draft} onDay={showDay} onCreate={newEvent} onOpen={showEvent}
              onReschedule={async (event) => {
                setError(null);
                if (await writeEvent(event.id, event)) {
                  setSelected(null);
                  setDraft(null);
                }
              }} />
          )}
          </div>
        </div>
      </div>
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
        title={t('calendar.delete.title')}
        body={deleteTarget?.recurrence ? t('calendar.repeat.series') + ' ' + t('calendar.delete.description') : t('calendar.delete.description')}
        cancelLabel={t('calendar.cancel')}
        confirm={<Button type="button" onClick={deleteEvent}>{t('calendar.delete')}</Button>}
      />
    </section>
  );
}
