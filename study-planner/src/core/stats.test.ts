import { describe, expect, it } from 'vitest';
import { dateOfRef, monthGrid, refForDate } from './periods';
import { dailyMinutes, groupTotals, heatLevel, hourHistogram, longestSession, maxEntry, minutesByDay, minutesBySubject, streaks } from './stats';

const t = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime();

describe('periods', () => {
  it('주간/월간 페이지 번호', () => {
    expect(dateOfRef(refForDate('week', '2026-12-17'))).toBe('2026-12-14');
    expect(dateOfRef(refForDate('month', '2026-12-17'))).toBe('2026-12-01');
    expect(dateOfRef({ section: 'month', index: refForDate('month', '2026-12-17').index + 2 })).toBe('2027-01-01');
  });
  it('월요일 시작 달력', () => {
    const g = monthGrid('2026-12-01');
    expect(g[0]).toBe('2026-11-30');
    expect(g.length % 7).toBe(0);
    expect(g).toContain('2026-12-31');
  });
});

describe('stats', () => {
  const sessions = [
    { subjectId: 'a', start: t(14, 9), end: t(14, 11), pauses: [] },
    { subjectId: 'b', start: t(15, 3), end: t(15, 5), pauses: [] }, // 4시 경계
  ];
  it('날짜별', () => {
    const m = minutesByDay(sessions, ['2026-12-14', '2026-12-15'], t(20, 0));
    expect(m.get('2026-12-14')).toBe(180);
    expect(m.get('2026-12-15')).toBe(60);
  });
  it('과목별', () => {
    const m = minutesBySubject(sessions, '2026-12-14', '2026-12-20', t(20, 0));
    expect(m.get('a')).toBe(120);
    expect(m.get('b')).toBe(120);
  });
  it('히트 레벨', () => {
    expect([0, 30, 90, 200, 400].map(heatLevel)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('장기 통계', () => {
  const S = (id: string, a: number, b: number) => ({ id, subjectId: 's1', start: a, end: b, pauses: [] });
  it('날짜별 분은 새벽 4시에서 나뉜다', () => {
    const m = dailyMinutes([S('a', t(10, 23), t(11, 5))], t(20, 0));
    expect(m.get('2026-12-10')).toBe(300);
    expect(m.get('2026-12-11')).toBe(60);
  });
  it('연속 공부일', () => {
    const m = new Map([['2026-12-01', 30], ['2026-12-02', 10], ['2026-12-03', 5], ['2026-12-07', 20], ['2026-12-08', 40]]);
    expect(streaks(m, '2026-12-09')).toEqual({ current: 2, longest: 3 });
    expect(streaks(m, '2026-12-10').current).toBe(0);
  });
  it('주/월 묶음과 최고 기록', () => {
    const m = new Map([['2026-12-14', 30], ['2026-12-20', 10], ['2026-12-21', 50]]);
    const w = groupTotals(m, 'week');
    expect(w.get('2026-12-14')).toBe(40);
    expect(maxEntry(w)).toEqual(['2026-12-21', 50]);
    expect(groupTotals(m, 'month').get('2026-12')).toBe(90);
  });
  it('시간대 분포와 최장 집중', () => {
    const list = [S('a', t(10, 9, 30), t(10, 11)), S('b', t(10, 20), t(10, 20, 40))];
    const h = hourHistogram(list, t(10, 4), t(11, 4), t(20, 0));
    expect(h[9]).toBe(30);
    expect(h[10]).toBe(60);
    expect(h[20]).toBe(40);
    expect(longestSession(list, t(20, 0))?.minutes).toBe(90);
  });
  it('통계 페이지는 1년 단위', () => {
    expect(dateOfRef(refForDate('stats', '2026-12-17'))).toBe('2026-01-01');
  });
});
