/**
 * 공부시간 집계 — 순수 모듈.
 * 모든 숫자는 세션(시작/종료/일시정지 구간) 기록에서만 계산한다. 두 번 입력하지 않는다.
 */
import { type DateKey, dayEnd, dayStart } from './day';

export interface Interval {
  start: number;
  end: number;
}

export interface SessionLike {
  start: number;
  /** 진행 중이면 null */
  end: number | null;
  pauses: { start: number; end: number | null }[];
}

/** 세션에서 일시정지를 뺀 실제 공부 구간들 */
export function activeIntervals(s: SessionLike, now: number = Date.now()): Interval[] {
  const end = s.end ?? now;
  if (end <= s.start) return [];
  const pauses = s.pauses
    .map((p) => ({ start: Math.max(p.start, s.start), end: Math.min(p.end ?? now, end) }))
    .filter((p) => p.end > p.start)
    .sort((a, b) => a.start - b.start);
  const out: Interval[] = [];
  let cursor = s.start;
  for (const p of pauses) {
    if (p.start > cursor) out.push({ start: cursor, end: p.start });
    cursor = Math.max(cursor, p.end);
  }
  if (end > cursor) out.push({ start: cursor, end });
  return out;
}

export function clipIntervals(list: Interval[], from: number, to: number): Interval[] {
  const out: Interval[] = [];
  for (const iv of list) {
    const s = Math.max(iv.start, from);
    const e = Math.min(iv.end, to);
    if (e > s) out.push({ start: s, end: e });
  }
  return out;
}

export const sumMs = (list: Interval[]) => list.reduce((t, iv) => t + (iv.end - iv.start), 0);

/** 하루(새벽 4시 기준)에 속한 공부 시간(ms). 4시를 넘긴 세션은 자동으로 나뉘어 계산된다. */
export function dayActiveMs(sessions: SessionLike[], key: DateKey, now: number = Date.now()): number {
  const from = dayStart(key);
  const to = dayEnd(key);
  return sessions.reduce((t, s) => t + sumMs(clipIntervals(activeIntervals(s, now), from, to)), 0);
}

export function dayTotalMinutes(sessions: SessionLike[], key: DateKey, now: number = Date.now()): number {
  return Math.floor(dayActiveMs(sessions, key, now) / 60_000);
}

export function splitHM(totalMinutes: number): { h: number; m: number } {
  const t = Math.max(0, Math.floor(totalMinutes));
  return { h: Math.floor(t / 60), m: t % 60 };
}
