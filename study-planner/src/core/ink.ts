/**
 * 필기 획 계산 — 순수 모듈 (좌표는 페이지 본문 기준 설계 단위).
 */
export type InkPoint = [number, number, number];

export interface BBox { x0: number; y0: number; x1: number; y1: number }

export function bbox(points: InkPoint[]): BBox {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of points) {
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1 };
}

/** 지우개: 점 (x,y) 반경 r 안에 닿는 획인가 */
export function hitsStroke(points: InkPoint[], x: number, y: number, r: number): boolean {
  const b = bbox(points);
  if (x < b.x0 - r || x > b.x1 + r || y < b.y0 - r || y > b.y1 + r) return false;
  const r2 = r * r;
  for (let i = 0; i < points.length; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[Math.min(i + 1, points.length - 1)];
    // 선분까지 거리
    const vx = bx - ax, vy = by - ay;
    const len2 = vx * vx + vy * vy;
    const t = len2 ? Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / len2)) : 0;
    const px = ax + vx * t - x, py = ay + vy * t - y;
    if (px * px + py * py <= r2) return true;
  }
  return false;
}

export function translatePoints(points: InkPoint[], dx: number, dy: number): InkPoint[] {
  return points.map(([x, y, p]) => [x + dx, y + dy, p]);
}

/** 획 중심이 속한 줄 번호 (top부터 rowH 간격, xRange 안) — 없으면 -1 */
export function rowOf(points: InkPoint[], top: number, rowH: number, rows: number, xMax: number): number {
  const b = bbox(points);
  const cx = (b.x0 + b.x1) / 2;
  const cy = (b.y0 + b.y1) / 2;
  if (cx < 0 || cx > xMax) return -1;
  const r = Math.floor((cy - top) / rowH);
  return r >= 0 && r < rows ? r : -1;
}
