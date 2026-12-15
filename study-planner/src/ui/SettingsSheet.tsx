import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { HAND_FONTS, HIGHLIGHTERS, HIGHLIGHTER_ORDER, PAPERS, type HandFont, type PaperTheme } from '../assets/registry';
import { db } from '../data/db';
import { addSubject, updateSubject } from '../data/repo';
import { setPrefs, usePrefs } from '../data/prefs';
import { HandInput } from './HandInput';
import { HighlightSwatch } from './Highlight';
import { Sheet } from './Sheet';

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const prefs = usePrefs();
  const subjects = useLiveQuery(() => db.subjects.orderBy('order').filter((s) => !s.archived).toArray(), []) ?? [];
  const [persisted, setPersisted] = useState<boolean | null>(null);
  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted);
  }, []);

  return (
    <Sheet title="설정" onClose={onClose}>
      <h3 className="sheet-h3">종이</h3>
      <div className="paper-chips">
        {(Object.keys(PAPERS) as PaperTheme[]).map((k) => (
          <button
            key={k}
            type="button"
            className={`paper-chip ${prefs.paper === k ? 'is-on' : ''}`}
            style={{ backgroundImage: `url(${PAPERS[k].texture})` }}
            onClick={() => setPrefs({ paper: k })}
          >
            {PAPERS[k].label}
          </button>
        ))}
      </div>

      <h3 className="sheet-h3">손글씨</h3>
      <div className="font-opts">
        {(Object.keys(HAND_FONTS) as HandFont[]).map((k) => (
          <button
            key={k}
            type="button"
            className={`font-opt ${prefs.font === k ? 'is-on' : ''}`}
            onClick={() => setPrefs({ font: k })}
          >
            <span className="font-sample" style={{ fontFamily: HAND_FONTS[k].family, fontSize: HAND_FONTS[k].size + 3 }}>
              오늘도 한 줄씩, 수학 2단원
            </span>
            <span className="print print-tiny">{HAND_FONTS[k].label}</span>
          </button>
        ))}
      </div>

      <h3 className="sheet-h3">과목과 형광펜</h3>
      <ul className="subject-list">
        {subjects.map((s) => (
          <li key={s.id} className="subject-row">
            <HandInput className="hand subject-row-name" seedKey={`set-${s.id}`} value={s.name} maxLength={8}
              onSave={(v) => v.trim() && updateSubject(s.id, { name: v.trim() })} ariaLabel="과목 이름" />
            <div className="color-opts">
              {HIGHLIGHTER_ORDER.map((c) => (
                <button key={c} type="button" className={`color-opt ${s.color === c ? 'is-on' : ''}`}
                  aria-label={HIGHLIGHTERS[c].label} onClick={() => updateSubject(s.id, { color: c })}>
                  <HighlightSwatch color={c} width={30} height={14} seedKey={`c-${s.id}-${c}`} />
                </button>
              ))}
            </div>
            <button type="button" className="link-btn" onClick={() => updateSubject(s.id, { archived: true })}>빼기</button>
          </li>
        ))}
      </ul>
      <button type="button" className="link-btn" onClick={() => addSubject('새 과목', HIGHLIGHTER_ORDER[subjects.length % 5])}>
        + 과목 추가
      </button>

      <p className="sheet-note">
        저장 공간: {persisted === null ? '확인 중' : persisted ? '영구 저장 허용됨 ✓' : '브라우저가 정리할 수 있음 (홈 화면 설치 시 안전)'}
      </p>
    </Sheet>
  );
}
