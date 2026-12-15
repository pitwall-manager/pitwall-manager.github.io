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

// ── 주간 / 월간 ──
import type { Goal, Review, WeekTodo } from './db';

const gid = (period: 'week' | 'month' | 'year', start: DateKey) => `${period}:${start}`;

export async function updateGoal(period: 'week' | 'month' | 'year', start: DateKey, patch: Partial<Goal>) {
  await db.transaction('rw', db.goals, async () => {
    const id = gid(period, start);
    const prev = await db.goals.get(id);
    await db.goals.put({ id, period, start, text: '', subjectTargets: {}, ...prev, ...patch });
  });
}

export async function updateReview(period: 'week' | 'month' | 'year', start: DateKey, patch: Partial<Review>) {
  await db.transaction('rw', db.reviews, async () => {
    const id = gid(period, start);
    const prev = await db.reviews.get(id);
    await db.reviews.put({ id, period, start, good: '', bad: '', next: '', ...prev, ...patch });
  });
}

export async function updateWeekTodo(start: DateKey, index: number, patch: Partial<WeekTodo>) {
  await db.transaction('rw', db.goals, async () => {
    const id = gid('week', start);
    const prev = await db.goals.get(id);
    const todos = [...(prev?.todos ?? [])];
    while (todos.length <= index) todos.push({ id: uid(), text: '', subjectId: null, done: false });
    todos[index] = { ...todos[index], ...patch };
    await db.goals.put({ id, period: 'week', start, text: '', subjectTargets: {}, ...prev, todos });
  });
}

/** 주간 할 일을 그날 일간 페이지의 빈 줄로 내려보내기 */
export async function sendTodoToDay(start: DateKey, index: number, date: DateKey): Promise<boolean> {
  const goal = await db.goals.get(gid('week', start));
  const todo = goal?.todos?.[index];
  if (!todo?.text.trim()) return false;
  const tasks = await db.tasks.where('date').equals(date).toArray();
  const used = new Set(tasks.filter((t) => t.text.trim() || t.subjectId).map((t) => t.slot));
  const slot = Array.from({ length: TASK_LINES }, (_, i) => i).find((i) => !used.has(i));
  if (slot === undefined) return false;
  await updateTask(date, slot, { text: todo.text, subjectId: todo.subjectId });
  await updateWeekTodo(start, index, { sentTo: date });
  return true;
}
