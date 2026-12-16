/**
 * 기간 집계 (순수). 전부 세션 기록에서만 계산 → 일간 → 주간 → 월간이 항상 일치.
 */
import { activeIntervals, clipIntervals, sumMs, type SessionLike } from './aggregate';
import { type DateKey, addDays, dayEnd, dayStart, diffDays, logicalDateKey, weekStartKey } from './day';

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

/* ───────── 장기 통계 ───────── */

/** 모든 세션 → 논리적 날짜별 분 (세션을 하루 경계로 잘라 한 번에 계산) */
export function dailyMinutes(sessions: SessionLike[], now: number): Map<DateKey, number> {
  const ms = new Map<DateKey, number>();
  for (const s of sessions) {
    for (const iv of activeIntervals(s, now)) {
      let t = iv.start;
      while (t < iv.end) {
        const key = logicalDateKey(t);
        const stop = Math.min(iv.end, dayEnd(key));
        ms.set(key, (ms.get(key) ?? 0) + (stop - t));
        t = stop;
      }
    }
  }
  return new Map([...ms].map(([k, v]) => [k, Math.floor(v / 60_000)]));
}

/** 연속 공부일: 오늘(또는 어제)까지 이어진 현재 연속, 기간 중 최장 연속 */
export function streaks(daily: Map<DateKey, number>, today: DateKey): { current: number; longest: number } {
  const days = [...daily].filter(([, v]) => v > 0).map(([k]) => k).sort();
  let longest = 0;
  let run = 0;
  let prev: DateKey | null = null;
  for (const d of days) {
    run = prev && diffDays(prev, d) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  const has = (d: DateKey) => (daily.get(d) ?? 0) > 0;
  let cur = 0;
  let d = has(today) ? today : addDays(today, -1);
  while (has(d)) {
    cur++;
    d = addDays(d, -1);
  }
  return { current: cur, longest };
}

/** 묶음 합계 (주: 월요일 키, 달: YYYY-MM) */
export function groupTotals(daily: Map<DateKey, number>, by: 'week' | 'month'): Map<string, number> {
  const out = new Map<string, number>();
  for (const [d, v] of daily) {
    const k = by === 'week' ? weekStartKey(d) : d.slice(0, 7);
    out.set(k, (out.get(k) ?? 0) + v);
  }
  return out;
}

export function maxEntry<K>(m: Map<K, number>): [K, number] | null {
  let best: [K, number] | null = null;
  for (const e of m) if (e[1] > 0 && (!best || e[1] > best[1])) best = e;
  return best;
}

/** 시계 시각(0~23시)별 공부 분 */
export function hourHistogram(sessions: SessionLike[], from: number, to: number, now: number): number[] {
  const out = new Array<number>(24).fill(0);
  for (const s of sessions) {
    for (const iv of clipIntervals(activeIntervals(s, now), from, to)) {
      let t = iv.start;
      while (t < iv.end) {
        const h = new Date(t);
        const next = new Date(h.getFullYear(), h.getMonth(), h.getDate(), h.getHours() + 1).getTime();
        const stop = Math.min(iv.end, next);
        out[h.getHours()] += (stop - t) / 60_000;
        t = stop;
      }
    }
  }
  return out.map(Math.floor);
}

/** 가장 긴 한 번의 집중 (분, 일시정지 제외) */
export function longestSession<T extends SessionLike>(sessions: T[], now: number): { session: T; minutes: number } | null {
  let best: { session: T; minutes: number } | null = null;
  for (const s of sessions) {
    const m = Math.floor(sumMs(activeIntervals(s, now)) / 60_000);
    if (m > 0 && (!best || m > best.minutes)) best = { session: s, minutes: m };
  }
  return best;
}
