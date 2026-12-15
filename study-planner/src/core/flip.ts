/**
 * 페이지 넘김 기하 — 순수 모듈.
 * 넘기는 종이의 좌표계: 제본선(spine) x=0, 바깥 가장자리 x=W.
 * 잡은 모서리 C=(W, cy)를 점 P로 끌면, C와 P의 수직이등분선이 접힌 선이 된다.
 */
export interface Pt { x: number; y: number }

export interface FoldGeom {
  /** 아직 넘어가지 않은 부분 (현재 페이지에서 보이는 영역) */
  flat: Pt[];
  /** 넘어간 부분 (펴지기 전 좌표). 이 영역을 접힌 선에 대해 대칭이동하면 뒷면이 된다 */
  flap: Pt[];
  /** 접힌 선 대칭이동 CSS matrix(a,b,c,d,e,f) */
  matrix: [number, number, number, number, number, number];
  M: Pt; // 접힌 선 위의 점 (C와 P의 중점)
  n: Pt; // 접힌 선의 단위 법선 (P → C 방향)
  dist: number; // |C - P|
}

const dot = (a: Pt, b: Pt) => a.x * b.x + a.y * b.y;

/** 종이가 제본선에서 떨어지지 않도록 P를 제한 */
export function clampCorner(P: Pt, W: number, H: number, cy: number): Pt {
  let p = { ...P };
  const lim = (s: Pt, r: number) => {
    const dx = p.x - s.x;
    const dy = p.y - s.y;
    const d = Math.hypot(dx, dy);
    if (d > r) p = { x: s.x + (dx * r) / d, y: s.y + (dy * r) / d };
  };
  lim({ x: 0, y: cy }, W);
  lim({ x: 0, y: H - cy }, Math.hypot(W, H));
  return p;
}

/** 볼록 다각형을 f(p) >= 0 인 반평면으로 자르기 (Sutherland–Hodgman) */
export function clipPolygon(poly: Pt[], f: (p: Pt) => number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const fa = f(a);
    const fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) {
      const t = fa / (fa - fb);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

export function foldGeometry(W: number, H: number, cy: number, P: Pt): FoldGeom | null {
  const C = { x: W, y: cy };
  const dx = C.x - P.x;
  const dy = C.y - P.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.5) return null;
  const n = { x: dx / dist, y: dy / dist };
  const M = { x: (C.x + P.x) / 2, y: (C.y + P.y) / 2 };
  const side = (p: Pt) => dot({ x: p.x - M.x, y: p.y - M.y }, n);
  const rect: Pt[] = [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }];
  const k = 2 * dot(M, n);
  return {
    flat: clipPolygon(rect, (p) => -side(p)),
    flap: clipPolygon(rect, side),
    matrix: [1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.y, 1 - 2 * n.y * n.y, k * n.x, k * n.y],
    M,
    n,
    dist,
  };
}

export const polygonCss = (pts: Pt[]) =>
  pts.length < 3 ? 'polygon(0 0, 0 0, 0 0)' : `polygon(${pts.map((p) => `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`).join(', ')})`;

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
