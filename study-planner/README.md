# 공부 플래너 (종이 플래너 감성)

React + Vite + TypeScript / IndexedDB(Dexie) / 백엔드 없음.

```bash
cd study-planner
npm install
npm run dev      # http://localhost:5173 (같은 와이파이의 폰/태블릿은 터미널에 나온 Network 주소로)
npm test         # 날짜/집계 순수 로직 테스트
npm run build    # dist/ 에 정적 파일 생성 (서비스 워커 sw.js 포함)
npx vite preview # 빌드 결과 확인 (오프라인 동작은 빌드에서만)
```

배포본: https://pitwall-manager.github.io/planner/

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
    periods.ts     일간/주간/월간/통계 페이지 번호 ↔ 날짜
    stats.ts       기간 합계, 히트맵, 연속 공부일, 최고 기록, 시간대 분포
  data/        ← Dexie 스키마 / 저장 함수 / 화면 설정 / 꾸미기 / JSON 백업
  assets/registry.ts ← 종이 텍스처·형광펜 색·폰트 경로를 한 곳에서 관리
  ui/          ← React 화면
public/assets/paper/*.svg ← 종이 텍스처 (스캔 이미지로 교체 가능)
public/manifest.webmanifest, public/icons/ ← 홈 화면 설치용
sw-template.js ← 오프라인 서비스 워커 (빌드 때 파일 목록이 채워짐)
```

## 진행 상황
- [x] 1단계: 세팅 + 종이 디자인 + 일간 페이지
- [x] 2단계: 타이머 + 형광펜 타임테이블
- [x] 3단계: 펜 필기 + 페이지 넘김 + 다음 날 페이지
- [x] 4단계: 주간 + 월간 + 자동 집계
- [x] 5단계: 꾸미기 + 손맛 디테일
- [x] 6단계: 통계 + PWA + 백업

## 데이터 지키기
- 모든 기록은 이 기기의 브라우저(IndexedDB)에만 저장됩니다. 서버로 보내지 않아요.
- 설정 → 백업 → **백업 파일 저장**으로 JSON 파일을 받아 두세요. 일주일이 지나면 앱이 먼저 알려 줍니다.
- 다른 기기로 옮길 때는 그 기기에서 **백업 불러오기** (현재 기록을 덮어씀).
- 아이폰/아이패드: Safari 공유 버튼 → 홈 화면에 추가. 홈 화면 앱이어야 저장 공간이 오래 유지됩니다.

## 안드로이드 앱 (APK)
- `android/` 는 Capacitor 프로젝트예요. 앱은 배포된 웹 플래너를 열어 보여주므로, 웹을 고치면 앱은 다시 설치할 필요가 없어요.
- `study-planner/android/` 나 `capacitor.config.ts` 를 바꿔 push 하면 GitHub Actions(`.github/workflows/planner-android.yml`)가 APK를 만들어 **Releases**에 올려요. Actions 탭에서 수동 실행도 돼요.
- 같은 키로 서명해야 새 APK가 기존 앱 위에 덮어 설치돼요. 저장소 Settings → Secrets and variables → Actions 에 아래 4개를 넣어 두세요.
  - `ANDROID_KEYSTORE_BASE64` (keystore 파일을 base64로), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`
  - 없으면 빌드마다 임시 키로 서명돼서, 새 APK를 깔려면 기존 앱을 지워야 해요 (지우기 전에 백업!).

## 공부 음악
- 타이머 카드의 ♪ 버튼. 바흐 골드베르크 변주곡 전곡(32곡) + 평균율 1권 전주곡·푸가(18곡) (연주 Kimiko Ishizaka, **CC0** 녹음, 출처 Wikimedia Commons).
- 작곡뿐 아니라 녹음 자체가 저작권이 없는 것만 넣었어요. 목록은 `src/assets/music.ts`.
- 한 곡(전주곡 1번)은 앱에 들어 있고, 나머지는 처음 들을 때 Commons에서 받아 저장 → 그다음부터 오프라인 재생.
- '타이머랑 같이 재생'을 켜면 타이머 시작/재개 때 재생, 일시정지/종료 때 멈춰요.
- 쇼팽·드뷔시: 앱이 사용자의 기기에서 Wikimedia Commons를 검색해 라이선스가 '퍼블릭 도메인' 또는 'CC0'인 녹음만 골라 목록에 넣어요 (`src/core/catalog.ts`, 일주일마다 새로 확인).
