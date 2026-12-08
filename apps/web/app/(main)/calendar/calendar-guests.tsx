import { useEffect, useId, useState } from 'react';
import { t } from '@ses/i18n';
import { Avatar, Button, Card, Input, cn } from '@ses/ui';
import { displayInitials } from '../../../lib/format/initials';
import type { searchCalendarGuests } from './calendar-actions';

type Guest = { readonly displayName: string; readonly email: string };
type SearchResult = { readonly query: string; readonly entries: readonly Guest[]; readonly failed: boolean };

export function CalendarGuests({ initialEmails, searchGuestsAction }: {
  readonly initialEmails: readonly string[];
  readonly searchGuestsAction: typeof searchCalendarGuests;
}) {
  const listId = useId();
  const [guests, setGuests] = useState<readonly Guest[]>(() => initialEmails.map((email) => ({ displayName: '', email })));
  const [text, setText] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState(-1);
  const [result, setResult] = useState<SearchResult | null>(null);
  const query = text.trim();
  const open = expanded && query.length >= 2 && guests.length < 30;
  const candidates = open && result?.query === query
    ? result.entries.filter(({ email }) => !guests.some((guest) => guest.email === email))
    : [];
  const status = result?.query !== query ? 'calendar.guests.loading'
    : result.failed ? 'calendar.guests.error' : 'calendar.guests.empty';

  useEffect(() => {
    if (!open) return;
    let current = true;
    const timer = window.setTimeout(() => {
      void searchGuestsAction(query).then((entries) => {
        if (current) setResult({ query, entries, failed: false });
      }).catch(() => {
        if (current) setResult({ query, entries: [], failed: true });
      });
    }, 200);
    return () => { current = false; window.clearTimeout(timer); };
  }, [open, query, searchGuestsAction]);

  function addGuest(guest: Guest) {
    setGuests((previous) => previous.length < 30 && !previous.some(({ email }) => email === guest.email)
      ? [...previous, guest] : previous);
    setText('');
    setActive(-1);
    setExpanded(false);
  }

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="relative">
        <Input role="combobox" aria-label={t('calendar.guests.placeholder')} aria-autocomplete="list"
          aria-controls={open ? listId : undefined} aria-expanded={open}
          aria-activedescendant={open && candidates[active] ? `${listId}-${active}` : undefined}
          placeholder={t('calendar.guests.placeholder')} maxLength={254} value={text}
          onFocus={() => setExpanded(true)} onBlur={() => setExpanded(false)}
          onChange={(event) => { setText(event.currentTarget.value); setActive(-1); setExpanded(true); }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') { setExpanded(false); setActive(-1); }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setExpanded(true);
              const delta = event.key === 'ArrowDown' ? 1 : -1;
              setActive((index) => Math.max(0, Math.min(candidates.length - 1, index + delta)));
            }
            if (event.key === 'Enter' && query !== '') {
              event.preventDefault();
              const guest = candidates[active] ?? (candidates.length === 1 ? candidates[0] : undefined);
              if (guest) addGuest(guest);
            }
          }} />
        {open && (
          <Card className="absolute inset-x-0 top-full z-10 max-h-56 overflow-auto p-1">
            <div id={listId} role="listbox" aria-label={t('calendar.guests.placeholder')}>
              {candidates.map((guest, index) => (
                <Button key={guest.email} id={`${listId}-${index}`} type="button" variant="ghost" role="option"
                  aria-selected={index === active} tabIndex={-1}
                  className={cn('flex h-auto min-h-11 w-full items-center justify-start gap-2 p-2 text-start',
                    index === active && 'bg-info-bg')}
                  onMouseDown={(event) => event.preventDefault()} onClick={() => addGuest(guest)}>
                  <Avatar initials={displayInitials(guest.displayName || guest.email)} title={guest.displayName || guest.email} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{guest.displayName || guest.email}</span>
                    {guest.displayName && <span className="block truncate text-cell text-fg-muted">{guest.email}</span>}
                  </span>
                </Button>
              ))}
            </div>
            {candidates.length === 0 && <p role="status" className="p-2 text-cell text-fg-muted">{t(status)}</p>}
          </Card>
        )}
      </div>
      <p className="text-cell text-fg-muted">{t(guests.length >= 30 ? 'calendar.guests.limit' : 'calendar.guests.hint')}</p>
      {guests.length > 0 && (
        <ul className="flex flex-col gap-1">
          {guests.map((guest) => (
            <li key={guest.email} className="flex min-w-0 items-center gap-2">
              <input type="hidden" name="invitees" value={guest.email} />
              <Avatar initials={displayInitials(guest.displayName || guest.email)} title={guest.displayName || guest.email} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-row text-fg">{guest.displayName || guest.email}</p>
                {guest.displayName && <p className="truncate text-cell text-fg-muted">{guest.email}</p>}
              </div>
              <Button type="button" variant="ghost" className="min-h-11 min-w-11 px-2"
                aria-label={t('calendar.guests.remove').replace('{name}', guest.displayName || guest.email)}
                onClick={() => setGuests((previous) => previous.filter(({ email }) => email !== guest.email))}>
                <span aria-hidden="true">×</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
