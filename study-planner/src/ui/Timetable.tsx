import { TIMETABLE_COLS, TIMETABLE_ROWS, hourLabelForRow } from '../core/day';
import { TT_CELL_W, TT_NUM_W, TT_ROW, TT_W } from './layout';

/**
 * 타임테이블 서식 (인쇄된 부분).
 * 세로 24행(4시~다음날 3시) × 가로 6칸(10분).
 * 형광펜 레이어는 2단계에서 .tt-hl 그룹에 그린다 (multiply라 선과 숫자가 비쳐 보임).
 */
export function Timetable({ children }: { children?: React.ReactNode }) {
  const H = TT_ROW * TIMETABLE_ROWS;
  const rows = Array.from({ length: TIMETABLE_ROWS }, (_, r) => r);
  return (
    <svg className="timetable" width={TT_W} height={H} viewBox={`0 0 ${TT_W} ${H}`}>
      <rect className="tt-numcol" x={0} y={0} width={TT_NUM_W} height={H} />
      {rows.map((r) => (
        <text key={r} className="tt-num" x={TT_NUM_W / 2} y={r * TT_ROW + TT_ROW / 2 + 0.5}>
          {hourLabelForRow(r)}
        </text>
      ))}
      <g className="tt-hl">{children}</g>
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
