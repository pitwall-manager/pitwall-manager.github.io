import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { HIGHLIGHTERS } from '../assets/registry';
import { hash32 } from '../core/jitter';
import { elapsedMs, formatClock, isPaused } from '../core/timer';
import { db } from '../data/db';
import { setPrefs, usePrefs } from '../data/prefs';
import { pauseTimer, resumeTimer, startTimer, stopTimer, useActiveSession } from '../data/timer';
import { HandText } from './HandText';
import { HighlightSwatch } from './Highlight';
import { useNow } from './useNow';

/** 책상 위에 놓인 타이머 카드: 과목 선택 → 시작 → 일시정지/재개 → 종료 */
export function TimerBar({ onFocus }: { onFocus: () => void }) {
  const active = useActiveSession();
  const prefs = usePrefs();
  const subjects = useLiveQuery(() => db.subjects.orderBy('order').filter((s) => !s.archived).toArray(), []) ?? [];
  const allSubjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const now = useNow(active ? 1000 : 60_000);
  const [picking, setPicking] = useState(false);

  const selected = subjects.find((s) => s.id === prefs.lastSubjectId) ?? subjects[0];
  const activeSubject = active ? allSubjects.find((s) => s.id === active.subjectId) : undefined;
  const paused = active ? isPaused(active) : false;
  const clock = active ? formatClock(elapsedMs(active, now)) : '0:00:00';

  // 탭 제목에도 경과 시간
  useEffect(() => {
    document.title = active ? `${paused ? '⏸' : '●'} ${clock} · 공부 플래너` : '공부 플래너';
  }, [active, paused, clock]);

  const shown = active ? activeSubject : selected;

  return (
    <div className={`timer-card paper-card ${active ? (paused ? 'is-paused' : 'is-running') : ''}`}>
      <button
        type="button"
        className="timer-subject"
        disabled={!!active}
        onClick={() => setPicking((p) => !p)}
        aria-label="과목 선택"
      >
        {shown && (
          <>
            <HighlightSwatch className="timer-subject-hl" color={shown.color} width={64} height={16} seedKey={`timer-${shown.id}`} />
            <span className="timer-subject-name"><HandText text={shown.name} seed={hash32(shown.id)} /></span>
          </>
        )}
        {!active && <span className="timer-caret">▾</span>}
      </button>

      <div className="timer-clock" aria-live="off">{clock}</div>

      <div className="timer-actions">
        {!active && (
          <button type="button" className="timer-btn timer-btn--start" disabled={!selected} onClick={() => selected && startTimer(selected.id)}>
            시작
          </button>
        )}
        {active && !paused && <button type="button" className="timer-btn" onClick={() => pauseTimer(active.id)}>일시정지</button>}
        {active && paused && <button type="button" className="timer-btn timer-btn--start" onClick={() => resumeTimer(active.id)}>재개</button>}
        {active && <button type="button" className="timer-btn timer-btn--stop" onClick={() => stopTimer(active.id)}>종료</button>}
        <button type="button" className="timer-btn timer-btn--icon" onClick={onFocus} aria-label="집중 모드" title="집중 모드">
          <svg viewBox="0 0 20 20" width="18" height="18"><path d="M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </button>
      </div>

      {picking && !active && (
        <div className="timer-picker paper-card">
          {subjects.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`subject-opt ${s.id === selected?.id ? 'is-on' : ''}`}
              onClick={() => {
                setPrefs({ lastSubjectId: s.id });
                setPicking(false);
              }}
            >
              <HighlightSwatch className="subject-hl" color={s.color} width={46} height={12} seedKey={`opt-${s.id}`} />
              <span className="subject-name"><HandText text={s.name} seed={hash32(s.id)} /></span>
              <span className="timer-ink-dot" style={{ background: HIGHLIGHTERS[s.color].ink }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
