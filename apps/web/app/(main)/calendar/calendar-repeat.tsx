import { useState } from 'react';
import { t } from '@ses/i18n';
import { Checkbox, Input, Select } from '@ses/ui';
import { formatWeekday, moveDay } from '../../../lib/calendar/calendar-date';
import { recurrenceUnits, type RecurrenceRule } from '../../../lib/calendar/calendar-recurrence';

const presets = ['none', 'daily', 'weekly', 'monthly', 'yearly', 'weekdays', 'custom'] as const;
type Preset = (typeof presets)[number];
const weekdays = [0, 1, 2, 3, 4, 5, 6];

export function CalendarRepeat({ day, initial }: { readonly day: string; readonly initial?: RecurrenceRule | null }) {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  const [preset, setPreset] = useState<Preset>(initial ? 'custom' : 'none');
  const [unit, setUnit] = useState<RecurrenceRule['unit']>(initial?.unit ?? 'week');
  const [interval, setInterval] = useState(String(initial?.interval ?? 1));
  const [selectedDays, setSelectedDays] = useState<readonly number[]>(initial?.weekdays ?? [weekday]);
  const [end, setEnd] = useState<RecurrenceRule['end']['kind']>(initial?.end.kind ?? 'never');
  const [until, setUntil] = useState(initial?.end.kind === 'date' ? initial.end.day : day);
  const [count, setCount] = useState(String(initial?.end.kind === 'count' ? initial.end.count : 10));

  const unitLabels = {
    day: 'calendar.repeat.unit.day',
    week: 'calendar.repeat.unit.week',
    month: 'calendar.repeat.unit.month',
    year: 'calendar.repeat.unit.year',
  } as const;
  const labels = {
    none: t('calendar.repeat.none'),
    daily: t('calendar.repeat.daily'),
    weekly: t('calendar.repeat.weekly').replace('{weekday}', formatWeekday(day)),
    monthly: t('calendar.repeat.monthly'),
    yearly: t('calendar.repeat.yearly'),
    weekdays: t('calendar.repeat.weekdays'),
    custom: t('calendar.repeat.custom'),
  };
  const unitForPreset = preset === 'daily' ? 'day' : preset === 'monthly' ? 'month' : preset === 'yearly' ? 'year' : 'week';
  const selected = preset === 'none' ? null : {
    unit: preset === 'custom' ? unit : unitForPreset,
    interval: preset === 'custom' ? Number(interval) : 1,
    weekdays: preset === 'custom' ? selectedDays : preset === 'weekdays' ? [1, 2, 3, 4, 5] : [weekday],
    end: end === 'date' ? { kind: end, day: until } : end === 'count' ? { kind: end, count: Number(count) } : { kind: end },
  };

  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1 text-cell text-fg">
        {t('calendar.repeat.label')}
        <Select aria-label={t('calendar.repeat.label')} value={preset} onChange={(event) => {
          const next = presets.find((value) => value === event.currentTarget.value);
          if (next) setPreset(next);
        }}>
          {presets.map((value) => <option key={value} value={value}>{labels[value]}</option>)}
        </Select>
      </label>
      {preset === 'custom' && (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 text-cell text-fg">
              {t('calendar.repeat.interval')}
              <Input type="number" min={1} max={99} required className="w-20"
                value={interval} onChange={(event) => setInterval(event.currentTarget.value)} />
            </label>
            <label className="flex flex-col gap-1 text-cell text-fg">
              {t('calendar.repeat.unit')}
              <Select aria-label={t('calendar.repeat.unit')} value={unit} onChange={(event) => {
                const next = recurrenceUnits.find((value) => value === event.currentTarget.value);
                if (next) setUnit(next);
              }}>
                {recurrenceUnits.map((value) => <option key={value} value={value}>{t(unitLabels[value])}</option>)}
              </Select>
            </label>
          </div>
          {unit === 'week' && (
            <fieldset className="flex flex-wrap gap-2">
              <legend className="text-cell text-fg">{t('calendar.repeat.weekday')}</legend>
              {weekdays.map((value) => (
                <label key={value} className="flex min-h-11 items-center gap-1 text-cell text-fg">
                  <Checkbox checked={selectedDays.includes(value)} onChange={(event) => {
                    const checked = event.currentTarget.checked;
                    setSelectedDays((current) => checked ? [...current, value] : current.filter((item) => item !== value));
                  }} />
                  {formatWeekday(moveDay(day, value - weekday))}
                </label>
              ))}
            </fieldset>
          )}
        </>
      )}
      {preset !== 'none' && (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-cell text-fg">
            {t('calendar.repeat.end')}
            <Select aria-label={t('calendar.repeat.end')} value={end} onChange={(event) => {
              const next = event.currentTarget.value;
              if (next === 'never' || next === 'date' || next === 'count') setEnd(next);
            }}>
              <option value="never">{t('calendar.repeat.never')}</option>
              <option value="date">{t('calendar.repeat.until')}</option>
              <option value="count">{t('calendar.repeat.count')}</option>
            </Select>
          </label>
          {end === 'date' && (
            <Input type="date" min={day} required aria-label={t('calendar.repeat.until')} className="w-auto"
              value={until} onChange={(event) => setUntil(event.currentTarget.value)} />
          )}
          {end === 'count' && (
            <Input type="number" min={1} max={730} required aria-label={t('calendar.repeat.count')} className="w-20"
              value={count} onChange={(event) => setCount(event.currentTarget.value)} />
          )}
        </div>
      )}
      <input type="hidden" name="recurrence" value={selected ? JSON.stringify(selected) : ''} />
    </div>
  );
}
