import { describe, expect, it } from 'vitest';
import { activeIntervals, dayTotalMinutes, splitHM } from './aggregate';

const t = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime();

describe('aggregate', () => {
  it('일시정지 구간은 빠진다', () => {
    const s = { start: t(15, 9), end: t(15, 10), pauses: [{ start: t(15, 9, 20), end: t(15, 9, 30) }] };
    expect(activeIntervals(s)).toHaveLength(2);
    expect(dayTotalMinutes([s], '2026-12-15')).toBe(50);
  });
  it('새벽 4시를 넘긴 세션은 날짜별로 나뉜다', () => {
    const s = { start: t(16, 3, 0), end: t(16, 5, 0), pauses: [] };
    expect(dayTotalMinutes([s], '2026-12-15')).toBe(60);
    expect(dayTotalMinutes([s], '2026-12-16')).toBe(60);
  });
  it('진행 중 세션은 now 기준', () => {
    const s = { start: t(15, 9), end: null, pauses: [] };
    expect(dayTotalMinutes([s], '2026-12-15', t(15, 9, 7))).toBe(7);
  });
  it('h/m 분리', () => {
    expect(splitHM(125)).toEqual({ h: 2, m: 5 });
  });
});
