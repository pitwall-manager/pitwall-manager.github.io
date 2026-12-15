/**
 * 시각 에셋 레지스트리.
 * 종이 텍스처 / 형광펜 획은 전부 여기서 경로로만 참조한다.
 * → 지금은 SVG, 나중에 실제 스캔 PNG로 바꿀 땐 이 파일의 경로만 교체하면 된다.
 */

const base = import.meta.env.BASE_URL;

export type PaperTheme = 'cream' | 'white' | 'kraft';

export const PAPERS: Record<PaperTheme, { label: string; texture: string; color: string }> = {
  cream: { label: '크림', texture: `${base}assets/paper/cream.svg`, color: '#f5eedd' },
  white: { label: '화이트', texture: `${base}assets/paper/white.svg`, color: '#fbfaf6' },
  kraft: { label: '크라프트', texture: `${base}assets/paper/kraft.svg`, color: '#c9a77b' },
};

export const DESK_TEXTURE = `${base}assets/desk.svg`;

export type HighlighterColor = 'yellow' | 'green' | 'pink' | 'sky' | 'orange';

/** 형광펜 잉크 색. 실제 칠은 multiply 블렌드 + 반투명으로 얹는다. */
export const HIGHLIGHTERS: Record<HighlighterColor, { label: string; ink: string }> = {
  yellow: { label: '노랑', ink: '#ffe342' },
  green: { label: '연두', ink: '#b2ec5d' },
  pink: { label: '분홍', ink: '#ff94c6' },
  sky: { label: '하늘', ink: '#86d3fb' },
  orange: { label: '주황', ink: '#ffb056' },
};

export const HIGHLIGHTER_ORDER: HighlighterColor[] = ['yellow', 'green', 'pink', 'sky', 'orange'];

export type HandFont = 'nanum' | 'gaegu' | 'gamja';

/** 손글씨 폰트 3종. size = 같은 칸에서 비슷한 크기로 보이도록 보정한 기준 크기(px, 16 이상 → iOS 확대 방지) */
export const HAND_FONTS: Record<HandFont, { label: string; family: string; size: number }> = {
  nanum: { label: '나눔손글씨 펜', family: "'Nanum Pen Script'", size: 21 },
  gaegu: { label: '개구', family: "'Gaegu'", size: 17 },
  gamja: { label: '감자꽃', family: "'Gamja Flower'", size: 16.5 },
};
