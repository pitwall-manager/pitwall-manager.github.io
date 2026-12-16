import { describe, expect, it } from 'vitest';
import {
  addDays, ddayLabel, dayEnd, dayStart, diffDays, hourLabelForRow,
  logicalDateKey, weekdayKo, weekStartKey,
} from './day';

describe('day', () => {
  it('새벽 4시 전은 전날로 친다', () => {
    expect(logicalDateKey(new Date(2026, 11, 16, 3, 59).getTime())).toBe('2026-12-15');
    expect(logicalDateKey(new Date(2026, 11, 16, 4, 0).getTime())).toBe('2026-12-16');
  });
  it('하루 범위는 04:00 ~ 다음날 04:00', () => {
    expect(dayStart('2026-12-15')).toBe(new Date(2026, 11, 15, 4).getTime());
    expect(dayEnd('2026-12-31')).toBe(new Date(2027, 0, 1, 4).getTime());
  });
  it('날짜 계산', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
    expect(diffDays('2026-12-15', '2027-01-01')).toBe(17);
  });
  it('요일 / 주 시작(월)', () => {
    expect(weekdayKo('2026-12-15')).toBe('화');
    expect(weekStartKey('2026-12-20')).toBe('2026-12-14');
  });
  it('D-day', () => {
    expect(ddayLabel('2026-12-20', '2026-12-15')).toBe('D-5');
    expect(ddayLabel('2026-12-15', '2026-12-15')).toBe('D-DAY');
    expect(ddayLabel('2026-12-10', '2026-12-15')).toBe('D+5');
  });
  it('타임테이블 숫자 4…12 1…12 1 2 3', () => {
    const labels = Array.from({ length: 24 }, (_, r) => hourLabelForRow(r));
    expect(labels).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3]);
  });
});
