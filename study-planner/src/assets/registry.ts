/**
 * 시각 에셋 레지스트리.
 * 종이 텍스처 / 형광펜 획은 전부 여기서 경로로만 참조한다.
 * → 지금은 SVG, 나중에 실제 스캔 PNG로 바꿀 땐 이 파일의 경로만 교체하면 된다.
 */

// CSS 변수(url(...))로 넘기면 상대경로가 CSS 파일 기준으로 풀리므로 절대 주소로 만든다
const base = typeof document !== 'undefined' ? new URL(import.meta.env.BASE_URL, document.baseURI).href : import.meta.env.BASE_URL;

export type PaperTheme = 'cream' | 'white' | 'kraft';

export const PAPERS: Record<PaperTheme, { label: string; texture: string; color: string }> = {
  cream: { label: '크림', texture: `${base}assets/paper/cream.svg`, color: '#f5eedd' },
  white: { label: '화이트', texture: `${base}assets/paper/white.svg`, color: '#fbfaf6' },
  kraft: { label: '크라프트', texture: `${base}assets/paper/kraft.svg`, color: '#c9a77b' },
};

export const DESK_TEXTURE = `${base}assets/desk.svg`;

export type HighlighterColor =
  | 'yellow' | 'lemon' | 'green' | 'mint' | 'sky' | 'blue'
  | 'lavender' | 'purple' | 'pink' | 'coral' | 'orange' | 'peach';

/** 형광펜 잉크 색 12가지. 실제 칠은 multiply 블렌드 + 반투명으로 얹는다. */
export const HIGHLIGHTERS: Record<HighlighterColor, { label: string; ink: string }> = {
  yellow: { label: '노랑', ink: '#ffe342' },
  lemon: { label: '레몬', ink: '#e9f25a' },
  green: { label: '연두', ink: '#b2ec5d' },
  mint: { label: '민트', ink: '#7fe3c4' },
  sky: { label: '하늘', ink: '#86d3fb' },
  blue: { label: '파랑', ink: '#93acff' },
  lavender: { label: '라벤더', ink: '#c6a9ff' },
  purple: { label: '보라', ink: '#e29cf0' },
  pink: { label: '분홍', ink: '#ff94c6' },
  coral: { label: '코랄', ink: '#ff8f84' },
  orange: { label: '주황', ink: '#ffb056' },
  peach: { label: '살구', ink: '#ffcf9e' },
};

export const HIGHLIGHTER_ORDER: HighlighterColor[] = [
  'yellow', 'green', 'pink', 'sky', 'orange', 'lavender', 'mint', 'coral', 'blue', 'lemon', 'purple', 'peach',
];

/** 아직 안 쓴 색부터 고르기 */
export function nextFreeColor(used: HighlighterColor[]): HighlighterColor {
  return HIGHLIGHTER_ORDER.find((c) => !used.includes(c)) ?? HIGHLIGHTER_ORDER[used.length % HIGHLIGHTER_ORDER.length];
}

/** 펜 잉크 (필기) */
export const PEN_INKS = {
  black: { label: '검정', ink: '#24211f' },
  blue: { label: '파랑', ink: '#27449a' },
  red: { label: '빨강', ink: '#b5322a' },
} as const;
export type PenInk = keyof typeof PEN_INKS;

export type HandFont = 'nanum' | 'gaegu' | 'gamja';

/** 손글씨 폰트 3종. size = 같은 칸에서 비슷한 크기로 보이도록 보정한 기준 크기(px, 16 이상 → iOS 확대 방지) */
export const HAND_FONTS: Record<HandFont, { label: string; family: string; size: number }> = {
  nanum: { label: '나눔손글씨 펜', family: "'Nanum Pen Script'", size: 21 },
  gaegu: { label: '개구', family: "'Gaegu'", size: 17 },
  gamja: { label: '감자꽃', family: "'Gamja Flower'", size: 16.5 },
};
