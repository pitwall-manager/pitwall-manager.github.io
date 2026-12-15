import { addDays, type DateKey } from '../core/day';
import { rowOf, translatePoints } from '../core/ink';
import { LEFT_W, TASK_H, TASK_TOP } from '../ui/layout';
import { db, uid, type Stroke, type Task } from './db';
import { TASK_LINES, updateDay } from './repo';
import { pageId } from './stores';

const rowOfStroke = (s: Stroke) => rowOf(s.stroke.points, TASK_TOP, TASK_H, TASK_LINES, LEFT_W);

async function lineContents(date: DateKey) {
  const [tasks, strokes] = await Promise.all([
    db.tasks.where('date').equals(date).toArray(),
    db.strokes.where('page').equals(pageId(date)).toArray(),
  ]);
  const inkByRow = new Map<number, Stroke[]>();
  for (const s of strokes) {
    const r = rowOfStroke(s);
    if (r >= 0) inkByRow.set(r, [...(inkByRow.get(r) ?? []), s]);
  }
  return { tasks, inkByRow };
}

/** 전날 못 끝낸 할 일 (글자나 필기가 있고, 체크 안 했고, 아직 안 옮긴 것) */
export async function unfinishedLines(date: DateKey): Promise<number[]> {
  const { tasks, inkByRow } = await lineContents(date);
  const bySlot = new Map(tasks.map((t) => [t.slot, t]));
  const out: number[] = [];
  for (let slot = 0; slot < TASK_LINES; slot++) {
    const t = bySlot.get(slot);
    const has = !!t?.text.trim() || inkByRow.has(slot);
    if (has && !t?.done && !t?.movedTo) out.push(slot);
  }
  return out;
}

export async function isPageEmpty(date: DateKey): Promise<boolean> {
  const { tasks, inkByRow } = await lineContents(date);
  return inkByRow.size === 0 && !tasks.some((t) => t.text.trim() || t.subjectId);
}

export const CARRIED = 'planner:carried';
export interface CarriedDetail { date: DateKey; slots: number[]; strokeIds: string[] }

/** 어제 못 끝낸 할 일을 오늘 빈 줄로 옮겨쓰기 (필기 줄은 획 그대로 복사) */
export async function carryOver(to: DateKey): Promise<CarriedDetail> {
  const from = addDays(to, -1);
  const lines = await unfinishedLines(from);
  const src = await lineContents(from);
  const dst = await lineContents(to);
  const used = new Set(dst.tasks.filter((t) => t.text.trim() || t.subjectId).map((t) => t.slot));
  dst.inkByRow.forEach((_, r) => used.add(r));
  const free = Array.from({ length: TASK_LINES }, (_, i) => i).filter((i) => !used.has(i));
  const srcBySlot = new Map(src.tasks.map((t) => [t.slot, t]));
  const detail: CarriedDetail = { date: to, slots: [], strokeIds: [] };
  const now = Date.now();

  await db.transaction('rw', db.tasks, db.strokes, db.days, async () => {
    for (const slot of lines) {
      const target = free.shift();
      if (target === undefined) break;
      const old = srcBySlot.get(slot);
      const t: Task = {
        id: `${to}#${target}`, date: to, slot: target,
        subjectId: old?.subjectId ?? null, text: old?.text ?? '', done: false, updatedAt: now,
      };
      await db.tasks.put(t);
      for (const s of src.inkByRow.get(slot) ?? []) {
        const id = uid();
        await db.strokes.add({
          id, page: pageId(to), createdAt: now + detail.strokeIds.length,
          stroke: { ...s.stroke, points: translatePoints(s.stroke.points, 0, (target - slot) * TASK_H) },
        });
        detail.strokeIds.push(id);
      }
      if (old) await db.tasks.update(old.id, { movedTo: to });
      else await db.tasks.put({ id: `${from}#${slot}`, date: from, slot, subjectId: null, text: '', done: false, movedTo: to, updatedAt: now });
      detail.slots.push(target);
    }
    await updateDay(to, { carry: 'done' });
  });
  window.dispatchEvent(new CustomEvent<CarriedDetail>(CARRIED, { detail }));
  return detail;
}
