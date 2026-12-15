/**
 * 형광펜 획 모양 — 순수 기하 모듈.
 * 양 끝은 형광펜 촉처럼 사선(평행사변형), 위/아래 가장자리는 미세하게 불규칙.
 */
import { mulberry32 } from './jitter';

export function highlighterPath(len: number, thick: number, seed: number, slantRatio = 0.38): string {
  const r = mulberry32(seed);
  const slant = Math.min(thick * slantRatio, len / 2);
  const wob = thick * 0.045;
  const n = Math.max(2, Math.round(len / 7));
  const top: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const yt = (r() - 0.5) * 2 * wob;
    const yb = thick + (r() - 0.5) * 2 * wob;
    top.push(`${(slant + (len - slant) * t).toFixed(2)} ${yt.toFixed(2)}`);
    bottom.push(`${(len - slant - (len - slant) * t).toFixed(2)} ${yb.toFixed(2)}`);
  }
  return `M${top.join(' L')} L${bottom.join(' L')} Z`;
}

/** 획마다 아주 미세한 기울기 (deg) */
export function strokeTilt(seed: number): number {
  return (mulberry32(seed ^ 0x5bd1e995)() - 0.5) * 1.1;
}
