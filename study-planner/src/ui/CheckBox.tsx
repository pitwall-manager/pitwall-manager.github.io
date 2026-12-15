import { useMemo, useRef } from 'react';
import { mulberry32, hash32 } from '../core/jitter';
import { playScratch, vibrate } from './feel';

/** 인쇄된 네모 + 손으로 그은 체크 (그려지는 애니메이션) */
export function CheckBox({ checked, onToggle, seedKey, moved }: { checked: boolean; onToggle: () => void; seedKey: string; moved?: boolean }) {
  const d = useMemo(() => {
    const r = mulberry32(hash32(seedKey));
    const j = (n: number) => ((r() - 0.5) * n).toFixed(2);
    // 짧게 내렸다가 길게 올려 긋는 체크 — 칸 밖으로 살짝 삐져나가게
    return `M${2.5 + +j(1.5)} ${9 + +j(1.5)} Q ${5 + +j(1)} ${11 + +j(1)} ${6.5 + +j(1)} ${14 + +j(1)} Q ${10 + +j(2)} ${6 + +j(2)} ${17 + +j(2)} ${-1 + +j(2)}`;
  }, [seedKey]);
  // 처음 그릴 땐 애니메이션 없이, 사용자가 누를 때만 그려지게
  const animate = useRef(false);

  return (
    <button
      type="button"
      className={`checkbox ${checked ? 'is-checked' : ''} ${animate.current ? 'animate' : ''}`}
      aria-pressed={checked}
      aria-label="완료"
      onClick={() => {
        animate.current = true;
        if (!checked) {
          playScratch();
          vibrate(12);
        }
        onToggle();
      }}
    >
      <span className="checkbox-box" />
      {moved && !checked && (
        <svg className="checkbox-mark checkbox-moved" viewBox="0 0 16 16" overflow="visible" aria-label="옮겨씀">
          <path d="M1 8.5 Q 7 7.6 14 8 M10 4.5 Q 12.5 6.5 14.5 8 Q 12 10 10.5 12" pathLength={1} />
        </svg>
      )}
      {checked && (
        <svg className="checkbox-mark" viewBox="0 0 16 16" overflow="visible">
          <path d={d} pathLength={1} />
        </svg>
      )}
    </button>
  );
}
