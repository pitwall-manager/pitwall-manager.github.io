import { useSyncExternalStore } from 'react';
import { db, uid, type Decoration } from './db';
import { createLiveStore } from './liveStore';

export const decoStore = createLiveStore<Decoration[]>((page) => db.decorations.where('page').equals(page).sortBy('z'));

/** 꾸미기 모드 UI 상태 (저장 안 함) */
export type DecoTool = 'select' | 'draw';
interface DecoUi { on: boolean; tool: DecoTool; selected: string | null; target: string | null }
let ui: DecoUi = { on: false, tool: 'select', selected: null, target: null };
const ls = new Set<() => void>();
export const getDecoUi = () => ui;
export function setDecoUi(p: Partial<DecoUi>) {
  ui = { ...ui, ...p };
  ls.forEach((l) => l());
}
export const useDecoUi = () => useSyncExternalStore((l) => (ls.add(l), () => ls.delete(l)), () => ui);

// ── 실행취소 ──
type Change = { before: Decoration | null; after: Decoration | null };
const undoStack: Change[][] = [];
const undoLs = new Set<() => void>();
export const decoUndoInfo = { subscribe: (l: () => void) => (undoLs.add(l), () => undoLs.delete(l)), size: () => undoStack.length };
const push = (c: Change[]) => {
  undoStack.push(c);
  undoLs.forEach((l) => l());
};

export async function addDeco(d: Omit<Decoration, 'id' | 'z'>): Promise<Decoration> {
  const top = await db.decorations.where('page').equals(d.page).toArray();
  const item: Decoration = { ...d, id: uid(), z: top.reduce((m, x) => Math.max(m, x.z), 0) + 1 };
  await db.decorations.add(item);
  push([{ before: null, after: item }]);
  setDecoUi({ selected: item.id });
  return item;
}

export async function saveDeco(before: Decoration, after: Decoration) {
  await db.decorations.put(after);
  push([{ before, after }]);
}

export async function removeDeco(d: Decoration) {
  await db.decorations.delete(d.id);
  push([{ before: d, after: null }]);
  setDecoUi({ selected: null });
}

export async function duplicateDeco(d: Decoration) {
  const { id: _id, z: _z, ...rest } = d;
  void _id; void _z;
  await addDeco({ ...rest, x: d.x + 18, y: d.y + 18 });
}

export async function reorderDeco(d: Decoration, dir: 1 | -1) {
  const list = await db.decorations.where('page').equals(d.page).sortBy('z');
  const i = list.findIndex((x) => x.id === d.id);
  const j = i + dir;
  if (j < 0 || j >= list.length) return;
  const a = { ...list[i], z: list[j].z };
  const b = { ...list[j], z: list[i].z };
  await db.decorations.bulkPut([a, b]);
  push([{ before: list[i], after: a }, { before: list[j], after: b }]);
}

export async function undoDeco() {
  const c = undoStack.pop();
  undoLs.forEach((l) => l());
  if (!c) return;
  for (const { before, after } of [...c].reverse()) {
    if (before) await db.decorations.put(before);
    else if (after) await db.decorations.delete(after.id);
  }
}

/** 이미지 파일 → 줄인 dataURL (IndexedDB 용량 절약) */
export function fileToDataUrl(file: File, max: number, type: 'image/jpeg' | 'image/png'): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL(type, 0.82));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

export async function addMySticker(file: File) {
  const src = await fileToDataUrl(file, 400, 'image/png');
  await db.assets.add({ id: uid(), kind: 'sticker', src, createdAt: Date.now() });
}
