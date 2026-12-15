import type { DateKey } from '../core/day';
import { db, uid, type DayPage, type PlanEvent, type Subject, type Task } from './db';

export const TASK_LINES = 15;
export const MEMO_LINES = 4;

export const taskId = (date: DateKey, slot: number) => `${date}#${slot}`;

export async function updateTask(date: DateKey, slot: number, patch: Partial<Task>) {
  const id = taskId(date, slot);
  await db.transaction('rw', db.tasks, async () => {
    const prev = await db.tasks.get(id);
    const next: Task = {
      id, date, slot, subjectId: null, text: '', done: false,
      ...prev, ...patch, updatedAt: Date.now(),
    };
    await db.tasks.put(next);
  });
}

export async function updateDay(date: DateKey, patch: Partial<Omit<DayPage, 'date'>>) {
  await db.transaction('rw', db.days, async () => {
    const prev = await db.days.get(date);
    await db.days.put({ date, goal: '', memo: Array(MEMO_LINES).fill(''), ...prev, ...patch });
  });
}

export async function updateMemoLine(date: DateKey, line: number, text: string) {
  await db.transaction('rw', db.days, async () => {
    const prev = await db.days.get(date);
    const memo = [...(prev?.memo ?? Array(MEMO_LINES).fill(''))];
    memo[line] = text;
    await db.days.put({ date, goal: prev?.goal ?? '', memo });
  });
}

export async function updateSubject(id: string, patch: Partial<Subject>) {
  await db.subjects.update(id, patch);
}

export async function addSubject(name: string, color: Subject['color']) {
  const count = await db.subjects.count();
  await db.subjects.add({ id: uid(), name, color, order: count });
}

export async function addEvent(e: Omit<PlanEvent, 'id'>) {
  await db.events.add({ ...e, id: uid() });
}

export async function removeEvent(id: string) {
  await db.events.delete(id);
}

/** 오늘 이후 가장 가까운 D-day 일정 */
export async function nextDday(today: DateKey): Promise<PlanEvent | undefined> {
  const list = await db.events.where('date').aboveOrEqual(today).sortBy('date');
  return list.find((e) => e.dday);
}

export async function requestPersistentStorage(): Promise<boolean | null> {
  if (!navigator.storage?.persist) return null;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}
