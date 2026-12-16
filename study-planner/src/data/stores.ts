import { type DateKey, dayEnd, dayStart } from '../core/day';
import { db, type DayPage, type Session, type Stroke, type Subject, type Task, type PlanEvent } from './db';
import { createLiveStore } from './liveStore';

export interface DayData {
  tasks: Task[];
  day: DayPage | undefined;
  sessions: Session[];
  strokes: Stroke[];
}

export const pageId = (date: DateKey) => `day:${date}`;

export const dayStore = createLiveStore<DayData>(async (date) => {
  const [tasks, day, sessions, strokes] = await Promise.all([
    db.tasks.where('date').equals(date).toArray(),
    db.days.get(date),
    db.sessions.where('start').below(dayEnd(date)).filter((s) => s.end === null || s.end > dayStart(date)).toArray(),
    db.strokes.where('page').equals(pageId(date)).sortBy('createdAt'),
  ]);
  return { tasks, day, sessions, strokes };
});

export const subjectStore = createLiveStore<Subject[]>(() => db.subjects.orderBy('order').toArray(), 600_000);
export const useSubjects = () => subjectStore.use('all') ?? [];

export const ddayStore = createLiveStore<PlanEvent | undefined>(async (today) => {
  const list = await db.events.where('date').aboveOrEqual(today).sortBy('date');
  return list.find((e) => e.dday);
});

export interface PeriodData {
  sessions: Session[];
  tasks: Task[];
  goal: import('./db').Goal | undefined;
  review: import('./db').Review | undefined;
  events: PlanEvent[];
}

export const goalId = (period: 'week' | 'month' | 'year', start: DateKey) => `${period}:${start}`;

async function loadPeriod(period: 'week' | 'month', start: DateKey, end: DateKey): Promise<PeriodData> {
  const from = dayStart(start);
  const to = dayEnd(end);
  const [sessions, tasks, goal, review, events] = await Promise.all([
    db.sessions.where('start').below(to).filter((s) => s.end === null || s.end > from).toArray(),
    db.tasks.where('date').between(start, end, true, true).toArray(),
    db.goals.get(goalId(period, start)),
    db.reviews.get(goalId(period, start)),
    db.events.where('date').between(start, end, true, true).sortBy('date'),
  ]);
  return { sessions, tasks, goal, review, events };
}

/** key = 주 시작(월요일) */
export const weekStore = createLiveStore<PeriodData>((start) => {
  const [y, m, d] = start.split('-').map(Number);
  const end = new Date(y, m - 1, d + 6);
  const endKey = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;
  return loadPeriod('week', start, endKey);
});

/** key = 달력 첫 칸 ~ 마지막 칸 범위를 'first|gridStart|gridEnd' 로 */
export const monthStore = createLiveStore<PeriodData>((key) => {
  const [first, gridStart, gridEnd] = key.split('|');
  return loadPeriod('month', first, gridEnd).then(async (p) => {
    // 달력 앞쪽(지난달) 칸 세션도 필요
    if (gridStart < first) {
      const extra = await loadPeriod('month', gridStart, first);
      const ids = new Set(p.sessions.map((s) => s.id));
      p.sessions.push(...extra.sessions.filter((s) => !ids.has(s.id)));
    }
    return p;
  });
});

export interface YearData {
  sessions: Session[];
  goal: import('./db').Goal | undefined;
}

/** key = 'YYYY-01-01'. 최근 12주 그래프를 위해 앞 해 마지막 12주도 함께 */
export const yearStore = createLiveStore<YearData>(async (first) => {
  const y = Number(first.slice(0, 4));
  const from = dayStart(first) - 84 * 86_400_000;
  const to = dayStart(`${y + 1}-01-01`);
  const [sessions, goal] = await Promise.all([
    db.sessions.where('start').below(to).filter((s) => s.end === null || s.end > from).toArray(),
    db.goals.get(goalId('year', first)),
  ]);
  return { sessions, goal };
});
