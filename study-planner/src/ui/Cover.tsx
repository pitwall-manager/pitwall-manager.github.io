import { useState } from 'react';
import { setPrefs, usePrefs } from '../data/prefs';
import { setDecoUi, useDecoUi } from '../data/deco';
import { DecoLayer } from './DecoLayer';
import { HandInput } from './HandInput';
import { PAGE_H, PAGE_W } from './layout';

export const COVER_COLORS: Record<string, { label: string; color: string; ink: string }> = {
  kraft: { label: '크라프트', color: '#b8905f', ink: '#3a2615' },
  navy: { label: '네이비', color: '#34405a', ink: '#efe6d2' },
  olive: { label: '올리브', color: '#6f7448', ink: '#f2ecd8' },
  rose: { label: '로즈', color: '#c4877f', ink: '#3d211c' },
  cream: { label: '크림', color: '#e9dcc0', ink: '#3b342c' },
};

/** 표지: 꾸미기 레이어가 붙은 하드커버. '열기'를 누르면 넘어가며 열린다 */
export function Cover({ left, onClose }: { left: number; onClose: () => void }) {
  const prefs = usePrefs();
  const ui = useDecoUi();
  const [opening, setOpening] = useState(false);
  const c = COVER_COLORS[prefs.coverColor] ?? COVER_COLORS.kraft;
  const open = () => {
    setDecoUi({ on: false, selected: null, target: null });
    setOpening(true);
    setTimeout(onClose, 850);
  };
  return (
    <>
    {left > 0 && <div className={`cover-shade ${opening ? 'is-opening' : ''}`} style={{ width: left + 12, height: PAGE_H + 20 }} />}
    <div className={`cover ${opening ? 'is-opening' : ''}`} style={{ left, width: PAGE_W, height: PAGE_H, ['--cover' as string]: c.color, ['--cover-ink' as string]: c.ink }}>
      <div className="cover-board" />
      <div className="cover-content">
        <div className="cover-label">
          <span className="print cover-kicker">{new Date().getFullYear()} STUDY PLANNER</span>
          <div className="cover-title">
            <HandInput className="hand" seedKey="cover-title" value={prefs.coverTitle} onSave={(v) => setPrefs({ coverTitle: v })} ariaLabel="표지 제목" maxLength={24} />
          </div>
          {!prefs.coverTitle && <span className="print print-tiny cover-hint">이름이나 올해 목표를 적어 보세요</span>}
        </div>
        <DecoLayer page="cover" interactive />
      </div>
      <div className="cover-bar">
        {Object.entries(COVER_COLORS).map(([k, v]) => (
          <button key={k} type="button" className={`cover-chip ${prefs.coverColor === k ? 'is-on' : ''}`} style={{ background: v.color }} onClick={() => setPrefs({ coverColor: k })} aria-label={v.label} />
        ))}
        <button type="button" className="desk-btn desk-btn--small" onClick={() => setDecoUi({ on: !ui.on, target: 'cover', selected: null })}>{ui.on ? '꾸미기 끝' : '꾸미기'}</button>
        <button type="button" className="timer-btn timer-btn--start" onClick={open}>열기</button>
      </div>
    </div>
    </>
  );
}
