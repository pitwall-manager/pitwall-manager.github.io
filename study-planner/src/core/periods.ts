/**
 * 섹션별 페이지 번호 ↔ 날짜 (순수).
 * 일간: 1장 = 하루. 주간/월간: 1주(달) = 양면 2장 (짝수 = 왼쪽, 홀수 = 오른쪽).
 */
import { type DateKey, addDays, diffDays, parseKey, toKey, weekStartKey } from './day';

export type Section = 'month' | 'week' | 'day' | 'stats';
export const SECTION_ORDER: Section[] = ['month', 'week', 'day', 'stats'];

const EPOCH = '2020-01-06'; // 월요일

export const dayIndex = (d: DateKey) => diffDays(EPOCH, d);
export const dayOfIndex = (i: number) => addDays(EPOCH, i);

export const weekNo = (d: DateKey) => Math.floor(diffDays(EPOCH, weekStartKey(d)) / 7);
export const weekStartOfNo = (n: number) => addDays(EPOCH, n * 7);

export const monthNo = (d: DateKey) => {
  const { y, m } = parseKey(d);
  return (y - 2020) * 12 + (m - 1);
};
export const monthFirstOfNo = (n: number) => toKey(2020 + Math.floor(n / 12), (((n % 12) + 12) % 12) + 1, 1);

export interface PageRef { section: Section; index: number }

export function pagesPerUnit(section: Section) {
  return section === 'day' ? 1 : 2;
}

/** 해당 섹션에서 날짜가 들어있는 첫 페이지 */
export function refForDate(section: Section, d: DateKey): PageRef {
  if (section === 'day') return { section, index: dayIndex(d) };
  if (section === 'week') return { section, index: weekNo(d) * 2 };
  if (section === 'month') return { section, index: monthNo(d) * 2 };
  return { section, index: (parseKey(d).y - 2020) * 2 }; // 통계: 1년 = 양면
}

/** 페이지가 대표하는 날짜 (일간: 그날, 주간: 월요일, 월간: 1일) */
export function dateOfRef(r: PageRef): DateKey {
  if (r.section === 'day') return dayOfIndex(r.index);
  if (r.section === 'week') return weekStartOfNo(Math.floor(r.index / 2));
  if (r.section === 'month') return monthFirstOfNo(Math.floor(r.index / 2));
  return toKey(2020 + Math.floor(r.index / 2), 1, 1);
}

export function daysInMonth(first: DateKey): number {
  const { y, m } = parseKey(first);
  return new Date(y, m, 0).getDate();
}

/** 월요일 시작 달력: 6주 × 7일 날짜 (앞뒤 달 포함) */
export function monthGrid(first: DateKey): DateKey[] {
  const start = weekStartKey(first);
  const n = Math.ceil((diffDays(start, first) + daysInMonth(first)) / 7) * 7;
  return Array.from({ length: n }, (_, i) => addDays(start, i));
}
