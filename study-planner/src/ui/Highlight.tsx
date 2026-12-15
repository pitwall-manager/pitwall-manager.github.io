import { HIGHLIGHTERS, type HighlighterColor } from '../assets/registry';
import { highlighterPath, strokeTilt } from '../core/highlighter';
import { hash32 } from '../core/jitter';

/** 형광펜 한 획 (과목 표시 / 색 견본용). 타임테이블 획도 같은 모양 생성기를 쓴다. */
export function HighlightSwatch({
  color, width, height, seedKey, className,
}: { color: HighlighterColor; width: number; height: number; seedKey: string; className?: string }) {
  const seed = hash32(seedKey);
  return (
    <svg className={`hl-swatch ${className ?? ''}`} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <path
        d={highlighterPath(width, height, seed)}
        fill={HIGHLIGHTERS[color].ink}
        className="hl-ink"
        transform={`rotate(${strokeTilt(seed)} ${width / 2} ${height / 2})`}
      />
    </svg>
  );
}
