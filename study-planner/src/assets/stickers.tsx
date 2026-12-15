/**
 * 손그림 스티커 기본 팩 (SVG). 선은 잉크, 칠은 형광펜 multiply.
 * 나중에 실제 그림 PNG로 바꾸려면 이 맵의 항목을 <image href>로 바꾸면 된다.
 */
const L = { fill: 'none', stroke: '#2a2622', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const HL = (c: string) => ({ fill: c, opacity: 0.75, style: { mixBlendMode: 'multiply' as const } });

export const STICKERS: Record<string, { label: string; svg: React.ReactNode }> = {
  star: { label: '별', svg: <><path {...HL('#ffe342')} d="M50 10 61 37 90 39 67 57 75 86 50 70 25 86 33 57 10 39 39 37Z" /><path {...L} d="M50 9 Q55 24 61 36 Q76 37 90 39 Q78 49 67 58 Q71 72 75 87 Q62 78 50 70 Q37 79 25 86 Q29 71 33 57 Q21 48 10 39 Q25 37 39 37 Q44 22 50 9Z" /></> },
  heart: { label: '하트', svg: <><path {...HL('#ff94c6')} d="M50 85C20 62 12 45 18 31 25 15 44 17 50 33 56 17 75 15 82 31 88 45 80 62 50 85Z" /><path {...L} d="M50 86C21 63 11 46 17 31 24 14 44 16 50 32 C55 17 76 13 83 30 89 46 79 62 51 85" /></> },
  flower: { label: '꽃', svg: <><g {...HL('#ffb056')}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="50" cy="28" rx="13" ry="19" transform={`rotate(${a} 50 50)`} />)}</g><g {...L}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="50" cy="28" rx="13" ry="19" transform={`rotate(${a + 3} 50 50)`} />)}</g><circle cx="50" cy="50" r="9" fill="#ffe342" stroke="#2a2622" strokeWidth="3" /></> },
  sun: { label: '해', svg: <><circle {...HL('#ffe342')} cx="50" cy="50" r="22" /><circle {...L} cx="51" cy="49" r="21" /><g {...L}>{Array.from({ length: 10 }, (_, i) => <path key={i} d="M50 18 L50 6" transform={`rotate(${i * 36 + 4} 50 50)`} />)}</g><path {...L} d="M42 47 h1 M58 47 h1 M42 57 Q50 63 58 57" /></> },
  cloud: { label: '구름', svg: <><path {...HL('#86d3fb')} d="M22 70 Q8 68 12 54 Q14 42 28 44 Q30 26 48 28 Q62 18 72 34 Q90 32 90 50 Q94 68 76 70Z" /><path {...L} d="M23 71 Q7 69 11 54 Q14 41 28 43 Q31 25 48 27 Q63 17 73 33 Q91 31 91 50 Q95 69 76 70 Z" /></> },
  smile: { label: '스마일', svg: <><circle {...HL('#ffe342')} cx="50" cy="50" r="36" /><circle {...L} cx="49" cy="51" r="36" /><path {...L} d="M37 41 v6 M62 40 v6 M33 58 Q50 76 67 57" /></> },
  coffee: { label: '커피', svg: <><path {...HL('#ffcf9e')} d="M22 40 h48 l-6 40 h-36z" /><path {...L} d="M21 39 Q46 41 71 39 L64 81 Q46 83 28 81 Z M70 47 Q86 48 82 60 Q78 70 66 68 M36 30 Q32 22 38 16 M48 30 Q44 22 50 14 M60 30 Q56 22 62 16" /></> },
  pencil: { label: '연필', svg: <><path {...HL('#ffe342')} d="M20 70 L66 24 78 36 32 82Z" /><path {...L} d="M19 71 L66 23 Q73 28 79 36 L32 83 Z M19 71 L12 90 L32 83 M60 29 L73 42" /></> },
  check: { label: '참 잘했어요', svg: <><circle cx="50" cy="50" r="38" fill="none" stroke="#b5322a" strokeWidth="4" opacity="0.85" /><circle cx="50" cy="50" r="31" fill="none" stroke="#b5322a" strokeWidth="2" opacity="0.85" /><text x="50" y="46" textAnchor="middle" fontSize="15" fontWeight="700" fill="#b5322a" opacity="0.9" fontFamily="var(--print-family)">참 잘</text><text x="50" y="64" textAnchor="middle" fontSize="15" fontWeight="700" fill="#b5322a" opacity="0.9" fontFamily="var(--print-family)">했어요</text></> },
  arrow: { label: '화살표', svg: <><path {...L} d="M10 60 Q40 30 82 42 M70 30 Q78 37 84 43 Q76 48 70 56" /><path {...HL('#b2ec5d')} d="M8 66 Q40 36 84 48 l-2 8 Q42 46 14 72Z" /></> },
  fighting: { label: '화이팅', svg: <><path {...HL('#ff8f84')} d="M8 34 h84 l-6 16 6 16 h-84 l6-16z" /><path {...L} d="M8 34 Q50 32 92 34 L86 50 L92 66 Q50 68 8 66 L14 50 Z" /><text x="50" y="56" textAnchor="middle" fontSize="15" fontWeight="800" fill="#2a2622" fontFamily="var(--print-family)">FIGHTING!</text></> },
  cat: { label: '고양이', svg: <><path {...HL('#c6a9ff')} d="M20 80 Q16 40 26 22 L38 38 Q50 34 62 38 L74 22 Q84 40 80 80Z" /><path {...L} d="M20 81 Q15 40 26 21 L38 37 Q50 33 62 37 L74 21 Q85 40 80 81 Q50 86 20 81 M38 55 h1 M61 55 h1 M46 64 Q50 68 54 64 M30 63 L14 60 M30 68 L15 70 M70 63 L86 60 M70 68 L85 70" /></> },
};

export type TapePattern = 'stripe' | 'dot' | 'grid' | 'kraft' | 'mint' | 'pink';
export const TAPES: Record<TapePattern, { label: string; css: string }> = {
  stripe: { label: '줄무늬', css: 'repeating-linear-gradient(135deg, rgba(255,148,198,.75) 0 7px, rgba(255,240,245,.7) 7px 14px)' },
  dot: { label: '도트', css: 'radial-gradient(circle, rgba(60,90,160,.55) 2px, transparent 2.6px) 0 0/10px 10px, rgba(220,232,250,.75)' },
  grid: { label: '모눈', css: 'linear-gradient(rgba(80,120,80,.35) 1px, transparent 1px) 0 0/8px 8px, linear-gradient(90deg, rgba(80,120,80,.35) 1px, transparent 1px) 0 0/8px 8px, rgba(205,235,195,.75)' },
  kraft: { label: '크라프트', css: 'rgba(205,170,120,.8)' },
  mint: { label: '민트', css: 'rgba(127,227,196,.7)' },
  pink: { label: '분홍', css: 'rgba(255,170,190,.7)' },
};

export const POSTIT_COLORS = ['#fbeea0', '#ffd3e2', '#cdeefd', '#d8f3c0', '#ffdcb5'];
