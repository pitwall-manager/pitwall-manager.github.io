import { describe, expect, it } from 'vitest';
import { clampCorner, foldGeometry } from './flip';
import { hitsStroke, rowOf } from './ink';

describe('flip geometry', () => {
  it('모서리를 반쯤 끌면 접힌 영역이 생기고, 대칭이동하면 P가 C로 간다', () => {
    const g = foldGeometry(100, 140, 140, { x: 40, y: 140 })!;
    expect(g.flap.length).toBeGreaterThanOrEqual(3);
    const [a, b, c, d, e, f] = g.matrix;
    // C(100,140)의 대칭점은 P(40,140)
    expect(a * 100 + c * 140 + e).toBeCloseTo(40);
    expect(b * 100 + d * 140 + f).toBeCloseTo(140);
  });
  it('끝까지 넘기면 x=0 대칭 → 왼쪽으로 완전히 넘어감', () => {
    const g = foldGeometry(100, 140, 140, { x: -100, y: 140 })!;
    expect(g.flat.every((p) => Math.abs(p.x) < 1e-9)).toBe(true); // 남은 면적 0
    expect(g.matrix[0]).toBeCloseTo(-1);
  });
  it('제본선에서 떨어지지 않게 제한', () => {
    const p = clampCorner({ x: -300, y: 140 }, 100, 140, 140);
    expect(Math.hypot(p.x, p.y - 140)).toBeCloseTo(100);
  });
});

describe('ink', () => {
  it('지우개 히트 테스트', () => {
    const pts: [number, number, number][] = [[0, 0, 0.5], [10, 0, 0.5]];
    expect(hitsStroke(pts, 5, 2, 3)).toBe(true);
    expect(hitsStroke(pts, 5, 6, 3)).toBe(false);
  });
  it('획이 속한 할 일 줄', () => {
    expect(rowOf([[60, 140, 0.5], [90, 145, 0.5]], 131.9, 27, 15, 300)).toBe(0);
    expect(rowOf([[60, 200, 0.5]], 131.9, 27, 15, 300)).toBe(2);
    expect(rowOf([[400, 140, 0.5]], 131.9, 27, 15, 300)).toBe(-1);
  });
});
