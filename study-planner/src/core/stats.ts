/**
 * 기간 집계 (순수). 전부 세션 기록에서만 계산 → 일간 → 주간 → 월간이 항상 일치.
 */
import { activeIntervals, clipIntervals, sumMs, type SessionLike } from './aggregate';
import { type DateKey, dayEnd, dayStart } from './day';

interface S extends SessionLike { subjectId: string }

/** 날짜별 공부 분 */
export function minutesByDay(sessions: S[], dates: DateKey[], now: number): Map<DateKey, number> {
  const out = new Map<DateKey, number>();
  for (const d of dates) {
    const from = dayStart(d);
    const to = dayEnd(d);
    let ms = 0;
    for (const s of sessions) ms += sumMs(clipIntervals(activeIntervals(s, now), from, to));
    out.set(d, Math.floor(ms / 60_000));
  }
  return out;
}

/** 기간(논리적 날짜 from~to 포함) 과목별 분 */
export function minutesBySubject(sessions: S[], from: DateKey, to: DateKey, now: number): Map<string, number> {
  const a = dayStart(from);
  const b = dayEnd(to);
  const ms = new Map<string, number>();
  for (const s of sessions) {
    const v = sumMs(clipIntervals(activeIntervals(s, now), a, b));
    if (v > 0) ms.set(s.subjectId, (ms.get(s.subjectId) ?? 0) + v);
  }
  return new Map([...ms].map(([k, v]) => [k, Math.floor(v / 60_000)]));
}

export const sumValues = (m: Map<unknown, number>) => [...m.values()].reduce((a, b) => a + b, 0);

/** 히트맵 진하기 0~4 */
export function heatLevel(min: number): number {
  if (min <= 0) return 0;
  if (min < 60) return 1;
  if (min < 180) return 2;
  if (min < 300) return 3;
  return 4;
}

export function fmtHM(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}` : `${m}m`;
}
