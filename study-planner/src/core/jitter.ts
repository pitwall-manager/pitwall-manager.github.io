/**
 * 손글씨 흔들림 — 같은 글자/위치는 항상 같은 모양이 나오도록 결정적(seeded) 난수 사용.
 */

export function hash32(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Glyph {
  rot: number; // deg
  dx: number; // px
  dy: number; // px
  scale: number;
}

/** 글자 하나의 미세한 기울기/흔들림. 줄 전체는 완만하게 물결친다. */
export function glyphJitter(seed: number, index: number, char: string): Glyph {
  const r = mulberry32(seed ^ Math.imul(index + 1, 0x9e3779b1) ^ char.charCodeAt(0));
  const wave = Math.sin(index * 0.55 + (seed % 628) / 100) * 0.7;
  return {
    rot: (r() - 0.5) * 5, // ±2.5°
    dx: (r() - 0.5) * 0.6,
    dy: wave + (r() - 0.5) * 1.1,
    scale: 0.96 + r() * 0.08,
  };
}
