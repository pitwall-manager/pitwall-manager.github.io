import { useEffect, useRef, useState } from 'react';
import { hash32 } from '../core/jitter';
import type { Subject } from '../data/db';
import { HandText } from './HandText';
import { HighlightSwatch } from './Highlight';

/** 할 일 줄의 [과목] 칸: 누르면 과목 고르기 */
export function SubjectCell({
  subject, subjects, onPick, seedKey,
}: { subject: Subject | undefined; subjects: Subject[]; onPick: (id: string | null) => void; seedKey: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  return (
    <div className="subject-cell" ref={ref}>
      <button type="button" className="subject-btn" onClick={() => setOpen((o) => !o)} aria-label="과목 선택">
        {subject && (
          <>
            <HighlightSwatch className="subject-hl" color={subject.color} width={40} height={11} seedKey={seedKey} />
            <span className="subject-name">
              <HandText text={subject.name} seed={hash32(seedKey)} />
            </span>
          </>
        )}
      </button>
      {open && (
        <div className="subject-picker paper-card" role="menu">
          {subjects.map((s) => (
            <button
              key={s.id}
              type="button"
              role="menuitem"
              className={`subject-opt ${s.id === subject?.id ? 'is-on' : ''}`}
              onClick={() => {
                onPick(s.id);
                setOpen(false);
              }}
            >
              <HighlightSwatch className="subject-hl" color={s.color} width={46} height={12} seedKey={`opt-${s.id}`} />
              <span className="subject-name"><HandText text={s.name} seed={hash32(s.id)} /></span>
            </button>
          ))}
          <button type="button" className="subject-opt subject-opt--clear" onClick={() => { onPick(null); setOpen(false); }}>
            지우기
          </button>
        </div>
      )}
    </div>
  );
}
