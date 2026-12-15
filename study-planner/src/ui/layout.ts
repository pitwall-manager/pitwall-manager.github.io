/** 종이 한 장의 설계 크기 (A5 비율). 화면에는 scale로 맞춘다. */
export const PAGE_W = 560;
export const PAGE_H = 792;

export const M_TOP = 46;
export const M_OUTER = 34;
export const M_INNER = 46; // 제본 쪽 여백

export const HEAD_ROW = 52;
export const HEAD_SPLIT = 290;
export const BODY_GAP = 24;

export const TT_ROW = 24; // 타임테이블 한 행
export const TT_NUM_W = 22;
export const TT_CELL_W = 24;
export const TT_W = TT_NUM_W + TT_CELL_W * 6; // 166

export const TASK_H = 27;
export const MEMO_H = 36;
export const LEFT_W = 300;

/** 페이지 본문 기준 할 일 첫 줄 위치: 헤더(52×2 + 선 2.6) + 간격 24 + 윗선 1.3 */
export const TASK_TOP = HEAD_ROW * 2 + 2.6 + BODY_GAP + 1.3;
export const CONTENT_W = 480;
