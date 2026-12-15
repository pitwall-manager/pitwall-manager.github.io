import { useCallback, useEffect, useRef, useState } from 'react';
import { DESK_TEXTURE, HAND_FONTS, PAPERS } from '../assets/registry';
import { type DateKey, addDays, diffDays, parseKey, todayKey, weekdayKo } from '../core/day';
import { dateOfRef, refForDate, type PageRef, type Section } from '../core/periods';
import { dayStore, weekStore, monthStore, yearStore } from '../data/stores';
import { DailyPage } from './DailyPage';
import { WeekPage } from './WeekPage';
import { StatsPage } from './StatsPage';
import { backupDue, downloadBackup } from '../data/backup';
import { isIOS, isStandalone } from './install';
import { getPrefs, setPrefs as savePrefs } from '../data/prefs';
import { MonthPage, monthKey } from './MonthPage';
import { Page } from './Page';
import { DecoDrawer } from './DecoDrawer';
import { Cover } from './Cover';
import { decoStore, setDecoUi, useDecoUi } from '../data/deco';
import { usePrefs } from '../data/prefs';
import { requestPersistentStorage } from '../data/repo';
import { Pager, type PagerHandle, type Side } from './Pager';
import { PenTools } from './PenTools';
import { DdaySheet } from './DdaySheet';
import { IndexTabs } from './IndexTabs';
import { PAGE_H, PAGE_W } from './layout';
import { SettingsSheet } from './SettingsSheet';
import { SessionSheet } from './SessionSheet';
import { MusicSheet } from './MusicSheet';
import { TimerBar } from './TimerBar';
import { FocusTimer } from './FocusTimer';

function useViewport() {
  const get = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [vp, setVp] = useState(get);
  useEffect(() => {
    const on = () => setVp(get());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return vp;
}

const TAB_W = 44; // 설계 단위 (종이와 같이 scale됨)
const PAD = 14;
const NAV_H = 44 + 52 + 78; // 쪽 넘김 버튼 + 펜 꽂이 + 타이머 카드

/** 쪽 넘김 버튼 사이에 보이는 지금 쪽 이름 */
function pageLabel(r: PageRef, spread: boolean): string {
  const d = dateOfRef(r);
  const { y, m, d: dd } = parseKey(d);
  if (r.section === 'day') {
    if (!spread) return `${m}월 ${dd}일 (${weekdayKo(d)})`;
    const n = parseKey(addDays(d, 1));
    return n.m === m ? `${m}월 ${dd}–${n.d}일` : `${m}/${dd} – ${n.m}/${n.d}`;
  }
  if (r.section === 'week') {
    const e = parseKey(addDays(d, 6));
    return `${m}/${dd} – ${e.m}/${e.d} 주간`;
  }
  if (r.section === 'month') return `${y}년 ${m}월`;
  return `${y}년 통계`;
}

export function App() {
  const prefs = usePrefs();
  const { w, h } = useViewport();
  const [view, setViewRaw] = useState<PageRef>(() => refForDate('day', todayKey()));
  const [sheet, setSheet] = useState<'settings' | 'dday' | 'music' | null>(null);
  const [sessionsDate, setSessionsDate] = useState<DateKey | null>(null);
  const [focus, setFocus] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'backup'; days: number } | { kind: 'ios' } | null>(null);
  const [cover, setCover] = useState(false);
  const deco = useDecoUi();

  // 가로로 넓은 화면(태블릿/PC)은 양면 펼침, 세로 폰은 한 장
  const spread = w >= 900 && w > h * 1.1;
  const pagesW = spread ? PAGE_W * 2 : PAGE_W;
  let scale = Math.min((w - PAD * 2) / (pagesW + TAB_W), (h - PAD * 2 - NAV_H) / PAGE_H);
  if (scale < 0.55) scale = (w - PAD * 2) / (pagesW + TAB_W); // 너무 작아지면 가로 맞춤 + 세로 스크롤
  scale = Math.min(scale, 1.5);

  // 주간/월간 양면은 항상 왼쪽(짝수) 장부터
  const norm = useCallback((r: PageRef): PageRef => (spread && r.section !== 'day' && r.index % 2 ? { ...r, index: r.index - 1 } : r), [spread]);
  const setView = useCallback((r: PageRef) => setViewRaw(norm(r)), [norm]);
  const shown = norm(view);
  const viewDate = dateOfRef(shown);

  // 지금 섹션의 옆 페이지들 미리 읽기
  dayStore.usePrefetch(shown.section === 'day' ? Array.from({ length: 8 }, (_, i) => addDays(viewDate, i - 3)) : []);
  weekStore.usePrefetch(shown.section === 'week' ? [-7, 0, 7, 14].map((k) => addDays(viewDate, k)) : []);
  const keyOf = (r: PageRef) => {
    const d = dateOfRef(r);
    return r.section === 'day' ? `day:${d}` : `${r.section}:${d}:${((r.index % 2) + 2) % 2}`;
  };
  decoStore.usePrefetch(Array.from({ length: 8 }, (_, i) => keyOf({ section: shown.section, index: shown.index + i - 3 })));
  yearStore.usePrefetch(shown.section === 'stats' ? [-1, 0, 1].map((k) => dateOfRef({ section: 'stats', index: shown.index + k * 2 })) : []);
  monthStore.usePrefetch(shown.section === 'month' ? [-1, 0, 1].map((k) => monthKey(dateOfRef({ section: 'month', index: shown.index + k * 2 }))) : []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.paper = prefs.paper;
    root.dataset.inner = prefs.inner;
    root.dataset.ink = prefs.ink ? 'on' : 'off';
    root.style.setProperty('--paper-texture', `url(${PAPERS[prefs.paper].texture})`);
    root.style.setProperty('--paper-color', PAPERS[prefs.paper].color);
    root.style.setProperty('--desk-texture', `url(${DESK_TEXTURE})`);
    root.style.setProperty('--hand-family', HAND_FONTS[prefs.font].family);
    root.style.setProperty('--hand-size', `${HAND_FONTS[prefs.font].size}px`);
  }, [prefs]);

  useEffect(() => {
    requestPersistentStorage();
    // 첫 화면이 자리 잡은 뒤에 알림 확인
    const id = setTimeout(async () => {
      const days = await backupDue();
      if (days !== null) setNotice({ kind: 'backup', days });
      else if (isIOS() && !isStandalone() && !getPrefs().iosHintDismissed) setNotice({ kind: 'ios' });
    }, 2500);
    return () => clearTimeout(id);
  }, []);

  const book = useRef<PagerHandle>(null);
  // PC: 화살표 키로 넘기기. 입력 중엔 화살표가 커서 이동에 쓰이도록 무시
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') book.current?.go(1);
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') book.current?.go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(id);
  }, [toast]);

  /** 인덱스 탭: 지금 보던 날짜 근처로 */
  const onSection = (sec: Section) => {
    if (sec === 'stats') return book.current?.goTo(norm(refForDate('stats', shown.section === 'stats' ? todayKey() : viewDate)));
    const today = todayKey();
    const span = shown.section === 'day' ? (spread ? 2 : 1) : shown.section === 'week' ? 7 : 31;
    const inView = shown.section === 'stats' || diffDays(viewDate, today) >= 0 && diffDays(viewDate, today) < span;
    const focusDate = sec === 'day' && shown.section === 'day' ? today : inView ? today : viewDate;
    book.current?.goTo(norm(refForDate(sec, focusDate)));
  };
  const openDay = useCallback((d: DateKey) => book.current?.goTo(refForDate('day', d)), []);

  const openDday = useCallback(() => setSheet('dday'), []);
  const isToday = shown.section === 'day' && viewDate === todayKey();

  const renderPage = useCallback((ref: PageRef, side: Side, interactive: boolean) => {
    const d = dateOfRef(ref);
    const half = (((ref.index % 2) + 2) % 2) as 0 | 1;
    const key = ref.section === 'day' ? `day:${d}` : `${ref.section}:${d}:${half}`;
    return (
      <Page side={side} deco={key} interactive={interactive}>
        {ref.section === 'day' && <DailyPage date={d} interactive={interactive} onOpenDday={openDday} onOpenSessions={setSessionsDate} />}
        {ref.section === 'week' && <WeekPage start={d} half={half} interactive={interactive} onOpenDay={openDay} onToast={setToast} />}
        {ref.section === 'stats' && <StatsPage first={d} half={half} interactive={interactive} onOpenDay={openDay} />}
        {ref.section === 'month' && <MonthPage first={d} half={half} interactive={interactive} onOpenDay={openDay} onAddEvent={openDday} />}
      </Page>
    );
  }, [openDay, openDday]);

  return (
    <div className="desk">
      <div className="notebook-wrap" style={{ width: (pagesW + TAB_W) * scale, height: PAGE_H * scale }}>
        <div className="notebook" style={{ width: pagesW + TAB_W, height: PAGE_H, transform: `scale(${scale})` }}>
          <Pager ref={book} anchor={shown} onAnchor={setView} spread={spread} renderPage={renderPage} />
          <div className="tabs-anchor" style={{ left: pagesW }}>
            <IndexTabs active={shown.section} onSelect={onSection} onSettings={() => setSheet('settings')} onCover={() => setCover(true)} />
          </div>
          {cover && <Cover left={spread ? PAGE_W : 0} onClose={() => setCover(false)} />}
        </div>
      </div>

      {deco.on && !cover ? (
        <DecoDrawer fallbackPage={keyOf(shown)} />
      ) : (
        <>
          <nav className="page-nav" aria-label="쪽 넘기기">
            <button type="button" className="page-nav-btn" onClick={() => book.current?.go(-1)} aria-label="이전 쪽">‹</button>
            <span className="page-nav-label">{pageLabel(shown, spread)}</span>
            <button type="button" className="page-nav-btn" onClick={() => book.current?.go(1)} aria-label="다음 쪽">›</button>
            <button type="button" className={`desk-btn desk-btn--small page-nav-today ${isToday ? 'is-dim' : ''}`} onClick={() => book.current?.goTo(refForDate('day', todayKey()))}>오늘</button>
          </nav>
          <PenTools onDeco={() => setDecoUi({ on: true, target: keyOf(shown), selected: null })} />
          <TimerBar onFocus={() => setFocus(true)} onMusic={() => setSheet('music')} />
        </>
      )}

      {toast && <div className="toast paper-card">{toast}</div>}
      {notice && (
        <div className="notice paper-card" role="status">
          {notice.kind === 'backup' ? (
            <>
              <span>마지막 백업 후 {notice.days}일이 지났어요. 기록을 파일로 저장해 둘까요?</span>
              <button type="button" className="timer-btn timer-btn--start" onClick={() => { setNotice(null); downloadBackup().then(() => setToast('백업 파일을 저장했어요')).catch(() => {}); }}>지금 백업</button>
              <button type="button" className="desk-btn desk-btn--small" onClick={() => { savePrefs({ backupSnoozedAt: Date.now() }); setNotice(null); }}>나중에</button>
            </>
          ) : (
            <>
              <span>아이폰에서는 <b>공유(□↑) → 홈 화면에 추가</b>를 하면 앱처럼 열리고 기록도 더 안전하게 보관돼요.</span>
              <button type="button" className="desk-btn desk-btn--small" onClick={() => { savePrefs({ iosHintDismissed: true }); setNotice(null); }}>알겠어요</button>
            </>
          )}
        </div>
      )}
      {sheet === 'settings' && <SettingsSheet onClose={() => setSheet(null)} />}
      {sheet === 'dday' && <DdaySheet onClose={() => setSheet(null)} />}
      {sheet === 'music' && <MusicSheet onClose={() => setSheet(null)} />}
      {sessionsDate && <SessionSheet date={sessionsDate} onClose={() => setSessionsDate(null)} />}
      {focus && <FocusTimer onClose={() => setFocus(false)} />}
    </div>
  );
}
