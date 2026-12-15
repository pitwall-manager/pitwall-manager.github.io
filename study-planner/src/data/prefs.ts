import { useSyncExternalStore } from 'react';
import type { HandFont, PaperTheme } from '../assets/registry';

/** 화면 설정 — 첫 화면부터 깜빡임 없이 적용하려고 localStorage에 둔다. (백업에도 포함 예정) */
export interface Prefs {
  paper: PaperTheme;
  font: HandFont;
  lastSubjectId?: string;
}

const KEY = 'planner.prefs';
const DEFAULTS: Prefs = { paper: 'cream', font: 'nanum' };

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

export function usePrefs(): Prefs {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => current,
  );
}
