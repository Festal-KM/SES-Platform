import { useState } from 'react';
import { t } from '@ses/i18n';
import { Button, Card, cn } from '@ses/ui';
import { formatDay, formatMonth, formatWeekday, movePeriod, visibleDays } from '../../../lib/calendar/calendar-date';

type CalendarMiniProps = {
  readonly day: string;
  readonly today: string;
  readonly visible: readonly string[];
  readonly onSelect: (date: string) => void;
};

export function CalendarMini({ day, today, visible, onSelect }: CalendarMiniProps) {
  const [month, setMonth] = useState(day);
  const dates = visibleDays(month, 'month');

  return (
    <Card className="p-3">
      <nav aria-label={t('calendar.mini.label')} className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-1">
          <Button type="button" variant="ghost" className="min-h-11 min-w-11 px-2"
            aria-label={t('calendar.mini.previous')} onClick={() => setMonth(movePeriod(month, 'month', -1))}>
            ‹
          </Button>
          <h3 className="text-row font-semibold text-fg" aria-live="polite">{formatMonth(month)}</h3>
          <Button type="button" variant="ghost" className="min-h-11 min-w-11 px-2"
            aria-label={t('calendar.mini.next')} onClick={() => setMonth(movePeriod(month, 'month', 1))}>
            ›
          </Button>
        </div>
        <div className="grid grid-cols-7">
          {dates.slice(0, 7).map((date) => (
            <span key={date} className="py-1 text-center text-cell text-fg-muted">{formatWeekday(date)}</span>
          ))}
          {dates.map((date) => (
            <Button key={date} type="button" variant={date === day ? 'primary' : 'ghost'}
              aria-label={formatDay(date)} aria-current={date === today ? 'date' : undefined}
              aria-pressed={date === day} onClick={() => onSelect(date)}
              className={cn('min-h-11 min-w-11 px-0 text-cell xl:h-8 xl:min-h-8 xl:min-w-8',
                date === day ? 'font-semibold' : date === today && 'font-semibold text-brand',
                date !== day && visible.includes(date) && 'bg-bg-subtle',
                date.slice(0, 7) !== month.slice(0, 7) && date !== day && date !== today && 'text-fg-muted')}>
              {Number(date.slice(-2))}
            </Button>
          ))}
        </div>
      </nav>
    </Card>
  );
}
