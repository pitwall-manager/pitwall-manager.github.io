import { useLiveQuery } from 'dexie-react-hooks';
import { TRACKS } from '../assets/music';
import { next, toggle, useMusic } from '../data/music';
import { useEffect } from 'react';
import { HIGHLIGHTERS } from '../assets/registry';
import { hash32 } from '../core/jitter';
import { elapsedMs, formatClock, hhmm, isPaused } from '../core/timer';
import { db } from '../data/db';
import { usePrefs } from '../data/prefs';
import { pauseTimer, resumeTimer, startTimer, stopTimer, useActiveSession } from '../data/timer';
import { HandText } from './HandText';
import { useNow } from './useNow';

/** 화면이 꺼지지 않게 (지원하는 브라우저만) */
function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    const acquire = async () => {
      try {
        lock = await navigator.wakeLock.request('screen');
      } catch {
        /* 무시 */
      }
    };
    acquire();
    const onVis = () => document.visibilityState === 'visible' && acquire();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      lock?.release().catch(() => {});
    };
  }, [on]);
}

const R = 120;

/** 집중 모드: 종이 위에 인쇄된 스톱워치 */
export function FocusTimer({ onClose }: { onClose: () => void }) {
  const active = useActiveSession();
  const prefs = usePrefs();
  const subjects = useLiveQuery(() => db.subjects.orderBy('order').toArray(), []) ?? [];
  const now = useNow(250);
  useWakeLock(true);

  useEffect(() => {
    document.documentElement.requestFullscreen?.().catch(() => {});
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, [onClose]);

  const subject =
    subjects.find((s) => s.id === (active ? active.subjectId : prefs.lastSubjectId)) ??
    subjects.find((s) => !s.archived);
  const ms = active ? elapsedMs(active, now) : 0;
  const secs = Math.floor(ms / 1000);
  const minFrac = ((ms / 60_000) % 60) / 60;
  const paused = active ? isPaused(active) : false;
  const ink = subject ? HIGHLIGHTERS[subject.color].ink : '#ffe342';
  const C = 2 * Math.PI * (R - 6);

  return (
    <div className="focus">
      <div className="focus-paper">
        <button type="button" className="focus-close" onClick={onClose} aria-label="닫기">×</button>
        <div className="focus-subject">
          {subject && <span className="hand"><HandText text={subject.name} seed={hash32(subject.id)} /></span>}
          {active && <span className="print print-tiny">{hhmm(active.start)} 시작</span>}
        </div>

        <svg className="focus-dial" viewBox="-150 -150 300 300">
          <circle r={R + 8} className="dial-ring" />
          <circle r={R - 6} className="dial-hl" stroke={ink}
            strokeDasharray={`${C * minFrac} ${C}`} transform="rotate(-90)" />
          {Array.from({ length: 60 }, (_, i) => {
            const long = i % 5 === 0;
            return (
              <line key={i} className={long ? 'dial-tick dial-tick--long' : 'dial-tick'}
                x1={0} x2={0} y1={-R} y2={-R + (long ? 12 : 6)} transform={`rotate(${i * 6})`} />
            );
          })}
          {Array.from({ length: 12 }, (_, i) => {
            const a = ((i * 30 - 90) * Math.PI) / 180;
            return (
              <text key={i} className="dial-num" x={Math.cos(a) * (R - 26)} y={Math.sin(a) * (R - 26)}>
                {i === 0 ? 60 : i * 5}
              </text>
            );
          })}
          <g className="dial-hand" style={{ transform: `rotate(${secs * 6}deg)` }}>
            <line x1={0} y1={14} x2={0} y2={-R + 4} />
          </g>
          <circle r={4} className="dial-pin" />
        </svg>

        <div className={`focus-clock ${paused ? 'is-paused' : ''}`}>{formatClock(ms)}</div>

        <FocusMusic />
        <div className="focus-actions">
          {!active && subject && <button type="button" className="timer-btn timer-btn--start" onClick={() => startTimer(subject.id)}>시작</button>}
          {active && !paused && <button type="button" className="timer-btn" onClick={() => pauseTimer(active.id)}>일시정지</button>}
          {active && paused && <button type="button" className="timer-btn timer-btn--start" onClick={() => resumeTimer(active.id)}>재개</button>}
          {active && <button type="button" className="timer-btn timer-btn--stop" onClick={() => stopTimer(active.id)}>종료</button>}
        </div>
      </div>
    </div>
  );
}

/** 집중 모드 아래쪽의 작은 음악 조작 */
function FocusMusic() {
  const m = useMusic();
  const t = TRACKS.find((x) => x.id === m.trackId) ?? TRACKS[0];
  return (
    <div className="focus-music">
      <button type="button" className="music-btn" onClick={() => next(-1)} aria-label="이전 곡">⏮</button>
      <button type="button" className="music-btn" onClick={toggle} aria-label={m.playing ? '음악 일시정지' : '음악 재생'}>{m.loading ? '…' : m.playing ? '❚❚' : '▶'}</button>
      <button type="button" className="music-btn" onClick={() => next(1)} aria-label="다음 곡">⏭</button>
      <span className="print print-tiny focus-music-title">♪ {t.title}</span>
    </div>
  );
}
