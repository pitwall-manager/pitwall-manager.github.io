/**
 * 형광펜 획 모양 — 순수 기하 모듈.
 * 양 끝은 형광펜 촉처럼 사선(평행사변형), 위/아래 가장자리는 미세하게 불규칙.
 * 가장자리 흔들림은 절대 x 좌표 격자에서 뽑는다 → 획이 길어져도 이미 칠한 부분 모양은 그대로.
 */
import { hash32, mulberry32 } from './jitter';

const STEP = 5;

function noise(seed: number, i: number, edge: number): number {
  return mulberry32(seed ^ Math.imul(i + 7919, 0x27d4eb2d) ^ (edge * 0x165667b1))() - 0.5;
}

/** x0~x1 구간(중심선 기준)을 칠하는 획. y는 획 위쪽, thick은 굵기 */
export function highlighterStrokePath(x0: number, x1: number, y: number, thick: number, seed: number, slantRatio = 0.4): string {
  const len = Math.max(0.5, x1 - x0);
  const slant = Math.min(thick * slantRatio, len);
  const wob = thick * 0.05;
  // 중심선에서 시간이 정확히 맞도록 위는 오른쪽, 아래는 왼쪽으로 반씩
  const tl = x0 + slant / 2;
  const tr = x1 + slant / 2;
  const br = x1 - slant / 2;
  const bl = x0 - slant / 2;
  const edgeXs = (a: number, b: number) => {
    const xs = [a];
    for (let g = Math.ceil(a / STEP) * STEP; g < b; g += STEP) if (g > a) xs.push(g);
    xs.push(b);
    return xs;
  };
  const top = edgeXs(tl, tr).map((x) => `${x.toFixed(2)} ${(y + noise(seed, Math.round(x / STEP), 0) * 2 * wob).toFixed(2)}`);
  const bottom = edgeXs(bl, br)
    .reverse()
    .map((x) => `${x.toFixed(2)} ${(y + thick + noise(seed, Math.round(x / STEP), 1) * 2 * wob).toFixed(2)}`);
  return `M${top.join(' L')} L${bottom.join(' L')} Z`;
}

/** 견본용: 0~len 안에 들어가는 짧은 획 */
export function highlighterPath(len: number, thick: number, seed: number): string {
  const slant = thick * 0.4;
  return highlighterStrokePath(slant / 2, len - slant / 2, 0, thick, seed);
}

/** 획마다 아주 미세한 기울기 (deg) */
export function strokeTilt(seed: number): number {
  return (mulberry32(seed ^ 0x5bd1e995)() - 0.5) * 0.9;
}

/** 획마다 아주 미세한 세로 위치 차이 (px) */
export function strokeOffset(seed: number): number {
  return (mulberry32(seed ^ 0x1b873593)() - 0.5) * 1.4;
}

export const strokeSeed = (key: string) => hash32(key);
