import { useSyncExternalStore } from 'react';
import type { HandFont, PaperTheme, PenInk } from '../assets/registry';

/** 화면 설정 — 첫 화면부터 깜빡임 없이 적용하려고 localStorage에 둔다. (백업에도 포함 예정) */
export interface Prefs {
  paper: PaperTheme;
  font: HandFont;
  lastSubjectId?: string;
  penInk: PenInk;
  tool: 'pen' | 'eraser';
  /** 손가락·마우스로도 필기 (펜이 없는 기기용). 끄면 펜슬/S펜만 필기 */
  fingerInk: boolean;
  /** 페이지 넘김: auto(기기 성능 보고 결정) / simple */
  flip: 'auto' | 'simple';
  sound: boolean;
  haptics: boolean;
  /** 속지 무늬 */
  inner: 'plain' | 'grid' | 'lines';
  coverColor: string;
  coverTitle: string;
  lastBackupAt?: number;
  /** 백업 알림 '나중에' 를 누른 시각 */
  backupSnoozedAt?: number;
  iosHintDismissed?: boolean;
  firstUseAt?: number;
}

const KEY = 'planner.prefs';
const DEFAULTS: Prefs = { paper: 'cream', font: 'nanum', penInk: 'black', tool: 'pen', fingerInk: false, flip: 'auto', sound: true, haptics: true, inner: 'plain', coverColor: 'kraft', coverTitle: '' };

let current: Prefs = (() => {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return DEFAULTS;
  }
})();

const listeners = new Set<() => void>();

export function setPrefs(patch: Partial<Prefs>) {
  current = { ...current, ...patch };
  localStorage.setItem(KEY, JSON.stringify(current));
  listeners.forEach((l) => l());
}

export const getPrefs = () => current;

export function subscribePrefs(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => current,
  );
}
