/**
 * 세션 → 타임테이블 형광펜 획 계산 (순수).
 * - 1분 단위 (7분 = 칸의 70%)
 * - 일시정지 구간은 빈칸
 * - 한 행 안에서 이어진 같은 과목 시간은 획 하나
 * - 행을 넘어가면 다음 줄 처음부터 이어서
 */
import { activeIntervals, clipIntervals } from './aggregate';
import { type DateKey, dayEnd, dayStart, MINUTES_PER_ROW } from './day';
import type { TimerSession } from './timer';

export interface TTSegment {
  key: string; // 획의 고유 키 (모양 seed) — 진행 중에 길어져도 그대로
  row: number;
  from: number; // 행 안에서 시작 분 (0~60)
  to: number;
  subjectId: string;
  sessionId: string;
  live: boolean; // 지금 칠해지는 중
}

export function timetableSegments(sessions: TimerSession[], date: DateKey, now: number): TTSegment[] {
  const ds = dayStart(date);
  const de = dayEnd(date);
  const raw: TTSegment[] = [];
  for (const s of sessions) {
    const ivs = activeIntervals(s, now);
    const lastEnd = ivs.length ? ivs[ivs.length - 1].end : -1;
    for (const iv of clipIntervals(ivs, ds, de)) {
      const a = Math.floor((iv.start - ds) / 60_000);
      const b = Math.floor((iv.end - ds) / 60_000);
      if (b <= a) continue;
      const live = s.end === null && iv.end === lastEnd && lastEnd === now;
      for (let row = Math.floor(a / MINUTES_PER_ROW); row * MINUTES_PER_ROW < b; row++) {
        const base = row * MINUTES_PER_ROW;
        const from = Math.max(a, base) - base;
        const to = Math.min(b, base + MINUTES_PER_ROW) - base;
        if (to > from) {
          raw.push({ key: `${s.id}:${row}:${from}`, row, from, to, subjectId: s.subjectId, sessionId: s.id, live: live && b <= base + MINUTES_PER_ROW });
        }
      }
    }
  }
  raw.sort((x, y) => x.row - y.row || x.from - y.from);
  const out: TTSegment[] = [];
  for (const seg of raw) {
    const prev = out[out.length - 1];
    if (prev && prev.row === seg.row && prev.subjectId === seg.subjectId && seg.from <= prev.to) {
      prev.to = Math.max(prev.to, seg.to);
      prev.live = prev.live || seg.live;
    } else {
      out.push({ ...seg });
    }
  }
  return out;
}
