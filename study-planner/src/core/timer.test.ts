import { describe, expect, it } from 'vitest';
import { dayTotalMinutes } from './aggregate';
import { elapsedMs, pauseSession, resumeSession, splitSessionByDay, startSession, stopSession, timeOnLogicalDay } from './timer';
import { timetableSegments } from './timetable';

const t = (d: number, h: number, m = 0, s = 0) => new Date(2026, 11, d, h, m, s).getTime();

describe('timer', () => {
  it('시작/일시정지/재개/종료는 타임스탬프로만 계산', () => {
    let s = startSession('a', 's1', t(15, 9));
    s = pauseSession(s, t(15, 9, 20));
    expect(elapsedMs(s, t(15, 11))).toBe(20 * 60_000);
    s = resumeSession(s, t(15, 9, 30));
    s = stopSession(s, t(15, 10));
    expect(elapsedMs(s, t(15, 23))).toBe(50 * 60_000);
  });
  it('일시정지 중에 종료하면 일시정지 시작이 종료 시각', () => {
    let s = startSession('a', 's1', t(15, 9));
    s = pauseSession(s, t(15, 9, 40));
    s = stopSession(s, t(15, 11));
    expect(s.end).toBe(t(15, 9, 40));
    expect(s.pauses).toHaveLength(0);
  });
  it('새벽 4시를 넘긴 세션은 날짜별로 나눈다', () => {
    const s = stopSession(pauseSession(startSession('a', 's1', t(16, 3)), t(16, 3, 50)), t(16, 5));
    const r = resumeSession(pauseSession(startSession('b', 's1', t(16, 3)), t(16, 3, 50)), t(16, 4, 10));
    const parts = splitSessionByDay(stopSession(r, t(16, 5)));
    expect(parts.map((p) => p.id)).toEqual(['b', 'b~2026-12-16']);
    expect(dayTotalMinutes(parts, '2026-12-15')).toBe(50);
    expect(dayTotalMinutes(parts, '2026-12-16')).toBe(50);
    expect(splitSessionByDay(s)).toHaveLength(1);
  });
  it('논리적 하루의 시각 해석', () => {
    expect(timeOnLogicalDay('2026-12-15', '02:30')).toBe(t(16, 2, 30));
    expect(timeOnLogicalDay('2026-12-15', '09:00')).toBe(t(15, 9));
  });
});

describe('timetable segments', () => {
  it('1분 단위, 행 넘김, 일시정지 빈칸', () => {
    const s = { id: 'a', subjectId: 's1', start: t(15, 9, 50), end: t(15, 10, 17, 40), pauses: [{ start: t(15, 10, 5), end: t(15, 10, 10) }] };
    const segs = timetableSegments([s], '2026-12-15', t(15, 12));
    expect(segs.map((x) => [x.row, x.from, x.to])).toEqual([[5, 50, 60], [6, 0, 5], [6, 10, 17]]);
  });
  it('같은 과목이 이어지면 획 하나로', () => {
    const a = { id: 'a', subjectId: 's1', start: t(15, 9), end: t(15, 9, 20), pauses: [] };
    const b = { id: 'b', subjectId: 's1', start: t(15, 9, 20), end: t(15, 9, 30), pauses: [] };
    expect(timetableSegments([a, b], '2026-12-15', t(15, 12))).toHaveLength(1);
  });
  it('진행 중 획은 live', () => {
    const s = { id: 'a', subjectId: 's1', start: t(15, 9), end: null, pauses: [] };
    const segs = timetableSegments([s], '2026-12-15', t(15, 9, 7, 30));
    expect(segs[0]).toMatchObject({ from: 0, to: 7, live: true });
  });
});
