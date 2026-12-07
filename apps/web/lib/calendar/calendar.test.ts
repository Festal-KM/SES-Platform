import { describe, expect, it } from 'vitest';
import { movePeriod, todayInTokyo, visibleDays } from './calendar-date';
import { layoutTimedEvents } from './calendar-grid';
import { meetingLink, parseCalendarEvents } from './calendar-event';

describe('カレンダーの表示期間', () => {
  it('日付を日本時間で切り替える', () => {
    expect(todayInTokyo(new Date('2026-12-06T14:59:59Z'))).toBe('2026-12-06');
    expect(todayInTokyo(new Date('2026-12-06T15:00:00Z'))).toBe('2026-12-07');
  });

  it('曜日を揃え、年の境目を含む月と週を表示する', () => {
    const month = visibleDays('2027-01-31', 'month');
    expect(month).toHaveLength(42);
    expect(month[0]).toBe('2026-12-27');
    expect(month.at(-1)).toBe('2027-02-06');
    expect(visibleDays('2027-01-01', 'week')).toEqual(month.slice(0, 7));
  });

  it('月末から前後月へ進め、うるう日の翌日を算出する', () => {
    expect(movePeriod('2028-01-31', 'month', 1)).toBe('2028-02-01');
    expect(movePeriod('2028-02-29', 'day', 1)).toBe('2028-03-01');
    expect(visibleDays('2028-02-29', 'day')).toEqual(['2028-02-29']);
  });
});

describe('会議参加URL', () => {
  it.each([
    'https://meet.google.com/abc-defg-hij',
    'https://teams.microsoft.com/l/meetup-join/example',
    'https://teams.live.com/meet/123',
  ])('発行済み参加URLを登録できる %s', (url) => {
    expect(meetingLink(url)).toBe(url);
  });

  it.each([
    'javascript:alert(1)',
    'http://meet.google.com/abc-defg-hij',
    'https://meet.google.com.evil.example/abc-defg-hij',
    'https://teams.microsoft.com@evil.example/l/meetup-join/x',
    'https://meet.google.com/new',
  ])('対象外のURLを参加リンクに変換しない %s', (url) => {
    expect(meetingLink(url)).toBeNull();
  });
});

describe('タブに保存された予定', () => {
  it('正しい時刻形式で登録した予定を読み出す', () => {
    const event = {
      id: '0edcf310-8694-440e-9893-9c71f85a67fb',
      title: '面談',
      day: '2026-12-14',
      start: '09:00',
      end: '10:00',
      meeting: '',
    };
    expect(parseCalendarEvents(JSON.stringify([event]))).toEqual([event]);
    expect(parseCalendarEvents('{broken')).toEqual([]);
  });
});

describe('時間グリッドの重複予定', () => {
  it('重複する予定だけを横に並べ、空いた列を再利用する', () => {
    const events = [
      ['終日', '', ''],
      ['面談', '09:00', '11:00'],
      ['打ち合わせ', '09:30', '10:00'],
      ['定例', '10:00', '10:30'],
      ['振り返り', '11:00', '11:30'],
    ] as const;
    const records = events.map(([id, start, end]) => ({ id, title: id, day: '2026-12-07', start, end, meeting: '' }));

    expect(layoutTimedEvents(records).map(({ event, start, end, lane, lanes }) => [event.id, start, end, lane, lanes])).toEqual([
      ['面談', 540, 660, 0, 2],
      ['打ち合わせ', 570, 600, 1, 2],
      ['定例', 600, 630, 1, 2],
      ['振り返り', 660, 690, 0, 1],
    ]);
  });
});
