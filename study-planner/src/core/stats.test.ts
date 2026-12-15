import { describe, expect, it } from 'vitest';
import { dateOfRef, monthGrid, refForDate } from './periods';
import { heatLevel, minutesByDay, minutesBySubject } from './stats';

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
