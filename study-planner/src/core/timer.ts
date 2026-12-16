/**
 * 공부 타이머 — 순수 상태 전이 함수.
 * 시간은 항상 타임스탬프(시작/일시정지 구간)로만 계산한다. setInterval 누적 없음
 * → 앱 종료 / 화면 꺼짐 / 탭 전환 후에도 정확.
 */
import { activeIntervals, sumMs, type SessionLike } from './aggregate';
import { type DateKey, dayEnd, dayStart, logicalDateKey, parseKey, DAY_START_HOUR } from './day';

export interface TimerSession extends SessionLike {
  id: string;
  subjectId: string;
}

export const isRunning = (s: SessionLike) => s.end === null && !isPaused(s);
export const isPaused = (s: SessionLike) => s.end === null && s.pauses.some((p) => p.end === null);

export function startSession(id: string, subjectId: string, now: number): TimerSession {
  return { id, subjectId, start: now, end: null, pauses: [] };
}

export function pauseSession<T extends SessionLike>(s: T, now: number): T {
  if (s.end !== null || isPaused(s)) return s;
  return { ...s, pauses: [...s.pauses, { start: now, end: null }] };
}

export function resumeSession<T extends SessionLike>(s: T, now: number): T {
  if (!isPaused(s)) return s;
  return { ...s, pauses: s.pauses.map((p) => (p.end === null ? { ...p, end: now } : p)) };
}

/** 종료: 일시정지 중에 끝내면 그 일시정지 시작 시점이 종료 시각 */
export function stopSession<T extends SessionLike>(s: T, now: number): T {
  if (s.end !== null) return s;
  const open = s.pauses.find((p) => p.end === null);
  const end = open ? open.start : now;
  return { ...s, end, pauses: s.pauses.filter((p) => p.end !== null && p.start < end) };
}

export function elapsedMs(s: SessionLike, now: number): number {
  return sumMs(activeIntervals(s, now));
}

/** 새벽 4시를 넘긴 세션을 날짜별로 나눈다. 첫 조각은 원래 id 유지. */
export function splitSessionByDay<T extends TimerSession>(s: T): T[] {
  if (s.end === null) return [s];
  const out: T[] = [];
  let key: DateKey = logicalDateKey(s.start);
  let from = s.start;
  while (from < s.end) {
    const to = Math.min(s.end, dayEnd(key));
    const pauses = s.pauses
      .map((p) => ({ start: Math.max(p.start, from), end: Math.min(p.end ?? to, to) }))
      .filter((p) => p.end > p.start);
    out.push({ ...s, id: out.length === 0 ? s.id : `${s.id}~${key}`, start: from, end: to, pauses });
    from = to;
    key = logicalDateKey(to);
  }
  return out;
}

/** 'HH:MM'을 논리적 하루 안의 시각으로 (04:00 미만은 다음날 새벽) */
export function timeOnLogicalDay(key: DateKey, hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  const { y, m: mo, d } = parseKey(key);
  const day = h < DAY_START_HOUR ? d + 1 : d;
  return new Date(y, mo - 1, day, h, m).getTime();
}

export function hhmm(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** 수정한 시작/종료에 맞춰 일시정지 구간 정리 */
export function retime<T extends SessionLike>(s: T, start: number, end: number | null): T {
  const e = end ?? Infinity;
  return {
    ...s,
    start,
    end,
    pauses: s.pauses
      .map((p) => ({ start: Math.max(p.start, start), end: p.end === null ? null : Math.min(p.end, e) }))
      .filter((p) => p.end === null || p.end > p.start),
  };
}

export function formatClock(ms: number): string {
  const t = Math.floor(ms / 1000);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export { dayStart };
