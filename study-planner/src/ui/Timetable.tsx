import { useEffect, useRef, useState } from 'react';
import { HIGHLIGHTERS, type HighlighterColor } from '../assets/registry';
import { TIMETABLE_COLS, TIMETABLE_ROWS, hourLabelForRow, SLOT_MINUTES } from '../core/day';
import { highlighterStrokePath, strokeOffset, strokeSeed, strokeTilt } from '../core/highlighter';
import type { TTSegment } from '../core/timetable';
import { TT_CELL_W, TT_NUM_W, TT_ROW, TT_W } from './layout';

const THICK = TT_ROW * 0.65; // 실제 형광펜 굵기: 칸 높이의 65%
const minToX = (min: number) => TT_NUM_W + (min / SLOT_MINUTES) * TT_CELL_W;

/** 목표 값으로 부드럽게 따라가는 숫자 (차오르는 애니메이션) */
function useEased(target: number, from: number, ms = 900) {
  const [v, setV] = useState(from);
  const cur = useRef(from);
  useEffect(() => {
    const start = cur.current;
    if (start === target) return;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      cur.current = start + (target - start) * e;
      setV(cur.current);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function Stroke({ seg, color, animateIn }: { seg: TTSegment; color: HighlighterColor; animateIn: boolean }) {
  const seed = strokeSeed(seg.key);
  const x0 = minToX(seg.from);
  const target = minToX(seg.to);
  const x1 = useEased(target, animateIn ? x0 : target, seg.live ? 1100 : 700);
  const y = seg.row * TT_ROW + (TT_ROW - THICK) / 2 + strokeOffset(seed);
  return (
    <g transform={`rotate(${strokeTilt(seed).toFixed(3)} ${x0} ${y + THICK / 2})`}>
      <path className="tt-stroke" d={highlighterStrokePath(x0, x1, y, THICK, seed)} fill={HIGHLIGHTERS[color].ink} />
      {seg.live && <rect className="tt-nib" x={x1 - 1} y={y - 1} width={2.4} height={THICK + 2} fill={HIGHLIGHTERS[color].ink} />}
    </g>
  );
}

/**
 * 타임테이블: 인쇄된 서식 + 형광펜 레이어.
 * 형광펜은 multiply로 얹어서 칸 선과 숫자가 비쳐 보인다.
 */
export function Timetable({
  segments, colorOf, flash, onTap,
}: {
  segments: TTSegment[];
  colorOf: (subjectId: string) => HighlighterColor;
  flash: number; // 바뀔 때마다 한 번 반짝
  onTap?: () => void;
}) {
  const H = TT_ROW * TIMETABLE_ROWS;
  const rows = Array.from({ length: TIMETABLE_ROWS }, (_, r) => r);
  // 처음 그릴 때 이미 있던 획은 바로, 새로 생긴 획만 차오르게
  const seen = useRef<Set<string> | null>(null);
  const first = seen.current === null;
  if (first) seen.current = new Set(segments.map((s) => s.key));
  useEffect(() => {
    segments.forEach((s) => seen.current!.add(s.key));
  });

  return (
    <svg className="timetable" width={TT_W} height={H} viewBox={`0 0 ${TT_W} ${H}`} onClick={onTap}>
      <defs>
        <clipPath id="tt-cells">
          <rect x={TT_NUM_W} y={0} width={TT_W - TT_NUM_W + 1.5} height={H} />
        </clipPath>
        <filter id="hl-rough" x="-2%" y="-10%" width="104%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.3" />
        </filter>
      </defs>
      <rect className="tt-numcol" x={0} y={0} width={TT_NUM_W} height={H} />
      {rows.map((r) => (
        <text key={r} className="tt-num" x={TT_NUM_W / 2} y={r * TT_ROW + TT_ROW / 2 + 0.5}>
          {hourLabelForRow(r)}
        </text>
      ))}
      <g className="tt-hl" clipPath="url(#tt-cells)">
        <g key={flash} className={flash ? 'tt-flash' : undefined} filter="url(#hl-rough)">
          {segments.map((seg) => (
            <Stroke key={seg.key} seg={seg} color={colorOf(seg.subjectId)} animateIn={!first && !seen.current!.has(seg.key)} />
          ))}
        </g>
      </g>
      {Array.from({ length: TIMETABLE_COLS - 1 }, (_, c) => (
        <line key={`v${c}`} className="tt-line-soft" x1={TT_NUM_W + (c + 1) * TT_CELL_W} x2={TT_NUM_W + (c + 1) * TT_CELL_W} y1={0} y2={H} />
      ))}
      {rows.slice(1).map((r) => (
        <line key={`h${r}`} className="tt-line" x1={0} x2={TT_W} y1={r * TT_ROW} y2={r * TT_ROW} />
      ))}
      <line className="tt-line" x1={TT_NUM_W} x2={TT_NUM_W} y1={0} y2={H} />
      <line className="tt-line-strong" x1={0} x2={TT_W} y1={0} y2={0} />
      <line className="tt-line-strong" x1={0} x2={TT_W} y1={H} y2={H} />
    </svg>
  );
}
