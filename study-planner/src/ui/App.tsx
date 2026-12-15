import { useCallback, useEffect, useState } from 'react';
import { DESK_TEXTURE, HAND_FONTS, PAPERS } from '../assets/registry';
import { type DateKey, addDays, todayKey } from '../core/day';
import { usePrefs } from '../data/prefs';
import { requestPersistentStorage } from '../data/repo';
import { DailyPage } from './DailyPage';
import { DdaySheet } from './DdaySheet';
import { IndexTabs, type Section } from './IndexTabs';
import { PAGE_H, PAGE_W } from './layout';
import { Page } from './Page';
import { SettingsSheet } from './SettingsSheet';
import { SessionSheet } from './SessionSheet';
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
const NAV_H = 44 + 78; // 이동 버튼 + 타이머 카드

export function App() {
  const prefs = usePrefs();
  const { w, h } = useViewport();
  const [date, setDate] = useState<DateKey>(todayKey);
  const [sheet, setSheet] = useState<'settings' | 'dday' | null>(null);
  const [sessionsDate, setSessionsDate] = useState<DateKey | null>(null);
  const [focus, setFocus] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // 가로로 넓은 화면(태블릿/PC)은 양면 펼침, 세로 폰은 한 장
  const spread = w >= 900 && w > h * 1.1;
  const pagesW = spread ? PAGE_W * 2 : PAGE_W;
  let scale = Math.min((w - PAD * 2) / (pagesW + TAB_W), (h - PAD * 2 - NAV_H) / PAGE_H);
  if (scale < 0.55) scale = (w - PAD * 2) / (pagesW + TAB_W); // 너무 작아지면 가로 맞춤 + 세로 스크롤
  scale = Math.min(scale, 1.5);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.paper = prefs.paper;
    root.style.setProperty('--paper-texture', `url(${PAPERS[prefs.paper].texture})`);
    root.style.setProperty('--paper-color', PAPERS[prefs.paper].color);
    root.style.setProperty('--desk-texture', `url(${DESK_TEXTURE})`);
    root.style.setProperty('--hand-family', HAND_FONTS[prefs.font].family);
    root.style.setProperty('--hand-size', `${HAND_FONTS[prefs.font].size}px`);
  }, [prefs]);

  useEffect(() => {
    requestPersistentStorage();
  }, []);

  // 임시 이동 (3단계에서 페이지 넘김으로 바뀜). 입력 중엔 화살표가 커서 이동에 쓰이도록 무시
  const go = useCallback((n: number) => setDate((d) => addDays(d, n)), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(id);
  }, [toast]);

  const onSection = (s: Section) => {
    if (s !== 'day') setToast(s === 'stats' ? '통계는 6단계에서 열려요' : `${s === 'month' ? '월간' : '주간'}은 4단계에서 열려요`);
    else setDate(todayKey());
  };

  const openDday = () => setSheet('dday');
  const isToday = date === todayKey();

  return (
    <div className="desk">
      <div className="notebook-wrap" style={{ width: (pagesW + TAB_W) * scale, height: PAGE_H * scale }}>
        <div
          className={`notebook ${spread ? 'is-spread' : 'is-single'}`}
          style={{ width: pagesW, height: PAGE_H, transform: `scale(${scale})` }}
        >
          {spread ? (
            <>
              <Page side="left"><DailyPage date={date} onOpenDday={openDday} onOpenSessions={setSessionsDate} /></Page>
              <Page side="right"><DailyPage date={addDays(date, 1)} onOpenDday={openDday} onOpenSessions={setSessionsDate} /></Page>
              <div className="spread-gutter" />
            </>
          ) : (
            <Page side="single"><DailyPage date={date} onOpenDday={openDday} onOpenSessions={setSessionsDate} /></Page>
          )}
          <div className="tabs-anchor" style={{ left: pagesW }}>
            <IndexTabs active="day" onSelect={onSection} onSettings={() => setSheet('settings')} />
          </div>
        </div>
      </div>

      <div className="desk-nav">
        <button type="button" className="desk-btn" onClick={() => go(-1)} aria-label="이전 날">‹</button>
        <button type="button" className={`desk-btn desk-btn--today ${isToday ? 'is-dim' : ''}`} onClick={() => setDate(todayKey())}>오늘</button>
        <button type="button" className="desk-btn" onClick={() => go(1)} aria-label="다음 날">›</button>
      </div>

      <TimerBar onFocus={() => setFocus(true)} />

      {toast && <div className="toast paper-card">{toast}</div>}
      {sheet === 'settings' && <SettingsSheet onClose={() => setSheet(null)} />}
      {sheet === 'dday' && <DdaySheet onClose={() => setSheet(null)} />}
      {sessionsDate && <SessionSheet date={sessionsDate} onClose={() => setSessionsDate(null)} />}
      {focus && <FocusTimer onClose={() => setFocus(false)} />}
    </div>
  );
}
