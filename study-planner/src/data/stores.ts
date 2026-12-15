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
