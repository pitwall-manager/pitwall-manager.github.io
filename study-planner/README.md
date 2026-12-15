# 공부 플래너 (종이 플래너 감성)

React + Vite + TypeScript / IndexedDB(Dexie) / 백엔드 없음.

```bash
cd study-planner
npm install
npm run dev      # http://localhost:5173 (같은 와이파이의 폰/태블릿은 터미널에 나온 Network 주소로)
npm test         # 날짜/집계 순수 로직 테스트
npm run build    # dist/ 에 정적 파일 생성
```

## 구조

```
src/
  core/        ← UI와 분리된 순수 TS (React Native로 그대로 이전 가능)
    day.ts         새벽 4시 기준 하루, 날짜 계산, 타임테이블 좌표
    aggregate.ts   세션 → 일간 합계 (일시정지 제외, 4시 경계에서 나눔)
    jitter.ts      손글씨 글자별 흔들림 (결정적 난수)
    highlighter.ts 형광펜 획 모양 (사선 끝, 불규칙한 가장자리)
    timer.ts       타이머 상태 전이 / 4시 경계 분할 / 시각 수정
    timetable.ts   세션 → 타임테이블 획 (1분 단위, 행 넘김, 같은 과목 이어 긋기)
  data/        ← Dexie 스키마 / 저장 함수 / 화면 설정
  assets/registry.ts ← 종이 텍스처·형광펜 색·폰트 경로를 한 곳에서 관리
  ui/          ← React 화면
public/assets/paper/*.svg ← 종이 텍스처 (스캔 이미지로 교체 가능)
```

## 진행 상황
- [x] 1단계: 세팅 + 종이 디자인 + 일간 페이지
- [x] 2단계: 타이머 + 형광펜 타임테이블
- [x] 3단계: 펜 필기 + 페이지 넘김 + 다음 날 페이지
- [x] 4단계: 주간 + 월간 + 자동 집계
- [ ] 5단계: 꾸미기 + 손맛 디테일
- [ ] 6단계: 통계 + PWA + 백업
