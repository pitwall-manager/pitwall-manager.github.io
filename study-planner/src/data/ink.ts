import type { DateKey } from '../core/day';
import { db, uid, type InkStroke, type Stroke } from './db';
import { pageId } from './stores';

type Action = { kind: 'add'; ids: string[] } | { kind: 'erase'; strokes: Stroke[] };
const undoStack: Action[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
export const undoInfo = { subscribe: (l: () => void) => (listeners.add(l), () => listeners.delete(l)), size: () => undoStack.length };

export async function addStroke(date: DateKey, stroke: InkStroke) {
  const s: Stroke = { id: uid(), page: pageId(date), stroke, createdAt: Date.now() };
  await db.strokes.add(s);
  undoStack.push({ kind: 'add', ids: [s.id] });
  emit();
}

export async function eraseStrokes(list: Stroke[]) {
  if (!list.length) return;
  await db.strokes.bulkDelete(list.map((s) => s.id));
  const last = undoStack[undoStack.length - 1];
  // 한 번 문지른 동안 지운 건 실행취소 한 번에
  if (last?.kind === 'erase' && (last as { open?: boolean }).open) last.strokes.push(...list);
  else undoStack.push(Object.assign({ kind: 'erase' as const, strokes: [...list] }, { open: true }));
  emit();
}

export function endEraseGesture() {
  const last = undoStack[undoStack.length - 1] as { open?: boolean } | undefined;
  if (last) last.open = false;
}

export async function undo() {
  const a = undoStack.pop();
  if (!a) return;
  if (a.kind === 'add') await db.strokes.bulkDelete(a.ids);
  else await db.strokes.bulkPut(a.strokes);
  emit();
}
