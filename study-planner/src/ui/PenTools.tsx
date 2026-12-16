import { useSyncExternalStore } from 'react';
import { PEN_INKS, type PenInk } from '../assets/registry';
import { undo, undoInfo } from '../data/ink';
import { setPrefs, usePrefs } from '../data/prefs';

/** 책상 위 펜 꽂이: 필기 켜기/끄기, 켜면 검정/파랑/빨강 펜·지우개·실행취소 */
export function PenTools({ onDeco }: { onDeco: () => void }) {
  const prefs = usePrefs();
  const undoSize = useSyncExternalStore(undoInfo.subscribe, undoInfo.size);
  return (
    <div className={`pen-tools ${prefs.ink ? 'is-ink' : ''}`}>
      <button
        type="button"
        className={`desk-btn desk-btn--small desk-btn--toggle ink-toggle ${prefs.ink ? 'is-on' : ''}`}
        onClick={() => setPrefs({ ink: !prefs.ink })}
        aria-pressed={prefs.ink}
        title="켜면 펜·손가락으로 필기, 끄면 글자 입력과 체크"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
          <path d="M2 14 L3 10.5 L11 2.5 L13.5 5 L5.5 13 Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
        {prefs.ink ? '필기 켬' : '필기'}
      </button>
      {prefs.ink && (
        <>
          {(Object.keys(PEN_INKS) as PenInk[]).map((k) => (
            <button
              key={k}
              type="button"
              className={`pen ${prefs.tool === 'pen' && prefs.penInk === k ? 'is-on' : ''}`}
              style={{ ['--ink' as string]: PEN_INKS[k].ink }}
              onClick={() => setPrefs({ tool: 'pen', penInk: k })}
              aria-label={`${PEN_INKS[k].label} 펜`}
            >
              <svg viewBox="0 0 14 44" width="12" height="38">
                <path d="M7 1 L10 10 L10 43 L4 43 L4 10 Z" fill="var(--ink)" />
                <path d="M4 10 L10 10 L10 18 L4 18 Z" fill="rgba(255,255,255,.25)" />
              </svg>
            </button>
          ))}
          <button type="button" className={`pen eraser ${prefs.tool === 'eraser' ? 'is-on' : ''}`} onClick={() => setPrefs({ tool: 'eraser' })} aria-label="지우개">
            <svg viewBox="0 0 22 34" width="18" height="30">
              <rect x="2" y="2" width="18" height="30" rx="3" fill="#f2efe8" stroke="#9c8f80" />
              <rect x="2" y="2" width="18" height="11" rx="3" fill="#6b8fb5" />
            </svg>
          </button>
          <button type="button" className="desk-btn desk-btn--small" onClick={() => undo()} disabled={!undoSize} aria-label="실행취소">↶</button>
        </>
      )}
      <span className="pen-sep" />
      <button type="button" className="desk-btn desk-btn--small" onClick={onDeco}>꾸미기</button>
    </div>
  );
}
