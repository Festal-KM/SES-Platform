import { describe, expect, it } from 'vitest';
import { occurrenceDays, parseRecurrence, type RecurrenceRule } from './calendar-recurrence';

describe('繰り返し予定の表示期間', () => {
  it('間隔を空け、終了回数に過去の回を含める', () => {
    const rule: RecurrenceRule = { unit: 'day', interval: 2, weekdays: [], end: { kind: 'count', count: 4 } };
    expect(occurrenceDays('2026-12-01', rule, '2026-12-04', '2026-12-31'))
      .toEqual(['2026-12-05', '2026-12-07']);
  });

  it('週の途中から複数曜日を表示し、指定した終了日も含める', () => {
    const rule: RecurrenceRule = { unit: 'week', interval: 2, weekdays: [1, 3, 5],
      end: { kind: 'date', day: '2026-12-23' } };
    expect(occurrenceDays('2026-12-09', rule, '2026-12-07', '2026-12-31'))
      .toEqual(['2026-12-09', '2026-12-11', '2026-12-21', '2026-12-23']);
  });

  it('月次で対象の第何曜日がない月を飛ばす', () => {
    const rule: RecurrenceRule = { unit: 'month', interval: 1, weekdays: [], end: { kind: 'never' } };
    expect(occurrenceDays('2027-01-29', rule, '2027-02-01', '2027-05-31'))
      .toEqual(['2027-04-30']);
  });

  it('年次でうるう日がない年を飛ばす', () => {
    const rule: RecurrenceRule = { unit: 'year', interval: 1, weekdays: [], end: { kind: 'never' } };
    expect(occurrenceDays('2024-02-29', rule, '2027-01-01', '2028-12-31'))
      .toEqual(['2028-02-29']);
  });

  it('壊れた設定や曜日なしの週次は受け付けない', () => {
    expect(parseRecurrence('壊れた値')).toBeNull();
    expect(parseRecurrence(JSON.stringify({ unit: 'week', interval: 1, weekdays: [], end: { kind: 'never' } }))).toBeNull();
  });
});
