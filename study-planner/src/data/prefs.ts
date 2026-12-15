import { useSyncExternalStore } from 'react';
import type { HandFont, PaperTheme, PenInk } from '../assets/registry';

/** 화면 설정 — 첫 화면부터 깜빡임 없이 적용하려고 localStorage에 둔다. (백업에도 포함 예정) */
export interface Prefs {
  paper: PaperTheme;
  font: HandFont;
  lastSubjectId?: string;
  penInk: PenInk;
  tool: 'pen' | 'eraser';
  /** 필기 모드: 켜면 펜·손가락·마우스 모두 필기, 끄면 아무것도 필기 안 됨 (글자 입력/체크만) */
  ink: boolean;
  sound: boolean;
  haptics: boolean;
  /** 속지 무늬 */
  inner: 'plain' | 'grid' | 'lines';
  coverColor: string;
  coverTitle: string;
  lastBackupAt?: number;
  /** 음악: 마지막 곡, 볼륨(0~1), 타이머와 같이 재생 */
  musicTrack?: string;
  musicVolume: number;
  musicWithTimer: boolean;
  musicShuffle?: boolean;
  /** 백업 알림 '나중에' 를 누른 시각 */
  backupSnoozedAt?: number;
  iosHintDismissed?: boolean;
  firstUseAt?: number;
}

const KEY = 'planner.prefs';
const DEFAULTS: Prefs = { paper: 'cream', font: 'nanum', penInk: 'black', tool: 'pen', ink: false, sound: true, haptics: true, inner: 'plain', coverColor: 'kraft', coverTitle: '', musicVolume: 0.7, musicWithTimer: false };

let current: Prefs = (() => {
  try {
    const { fingerInk: _f, flip: _p, ...saved } = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return { ...DEFAULTS, ...saved };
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
