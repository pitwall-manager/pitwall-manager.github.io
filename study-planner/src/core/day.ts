/**
 * 날짜 / 하루 경계 / 타임테이블 좌표 계산 — UI와 무관한 순수 모듈.
 * 하루는 새벽 4시에 시작해서 다음날 새벽 4시에 끝난다.
 * (React Native로 옮길 때 그대로 재사용)
 */

export const DAY_START_HOUR = 4;
export const TIMETABLE_ROWS = 24;
export const TIMETABLE_COLS = 6;
export const SLOT_MINUTES = 10;
export const MINUTES_PER_ROW = TIMETABLE_COLS * SLOT_MINUTES; // 60

/** 'YYYY-MM-DD' (논리적 날짜: 새벽 4시 기준) */
export type DateKey = string;

export const WEEKDAYS_KO = ['월', '화', '수', '목', '금', '토', '일'] as const;

const pad = (n: number) => String(n).padStart(2, '0');

export function toKey(y: number, m: number, d: number): DateKey {
  const dt = new Date(y, m - 1, d);
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

export function parseKey(key: DateKey): { y: number; m: number; d: number } {
  const [y, m, d] = key.split('-').map(Number);
  return { y, m, d };
}

/** 타임스탬프가 속한 논리적 날짜 (00:00~03:59는 전날) */
export function logicalDateKey(ts: number): DateKey {
  const d = new Date(ts);
  if (d.getHours() < DAY_START_HOUR) d.setDate(d.getDate() - 1);
  return toKey(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export function todayKey(now: number = Date.now()): DateKey {
  return logicalDateKey(now);
}

/** 논리적 하루의 시작 (그날 04:00) */
export function dayStart(key: DateKey): number {
  const { y, m, d } = parseKey(key);
  return new Date(y, m - 1, d, DAY_START_HOUR).getTime();
}

/** 논리적 하루의 끝 (다음날 04:00, 미포함) */
export function dayEnd(key: DateKey): number {
  return dayStart(addDays(key, 1));
}

export function addDays(key: DateKey, n: number): DateKey {
  const { y, m, d } = parseKey(key);
  return toKey(y, m, d + n);
}

/** b - a (일) */
export function diffDays(a: DateKey, b: DateKey): number {
  const A = parseKey(a);
  const B = parseKey(b);
  return Math.round((Date.UTC(B.y, B.m - 1, B.d) - Date.UTC(A.y, A.m - 1, A.d)) / 86_400_000);
}

/** 월요일 = 0 … 일요일 = 6 */
export function weekdayIndex(key: DateKey): number {
  const { y, m, d } = parseKey(key);
  return (new Date(y, m - 1, d).getDay() + 6) % 7;
}

export function weekdayKo(key: DateKey): string {
  return WEEKDAYS_KO[weekdayIndex(key)];
}

/** 그 주의 월요일 */
export function weekStartKey(key: DateKey): DateKey {
  return addDays(key, -weekdayIndex(key));
}

export function ddayLabel(target: DateKey, today: DateKey): string {
  const n = diffDays(today, target);
  if (n === 0) return 'D-DAY';
  return n > 0 ? `D-${n}` : `D+${-n}`;
}

/** 타임테이블 행 번호(0~23) → 인쇄될 시 숫자 (4 5 … 12 1 … 12 1 2 3) */
export function hourLabelForRow(row: number): number {
  const h12 = (DAY_START_HOUR + row) % 12;
  return h12 === 0 ? 12 : h12;
}

/** 하루 시작부터 지난 분 (소수 포함) */
export function minuteOfDay(ts: number, key: DateKey): number {
  return (ts - dayStart(key)) / 60_000;
}
