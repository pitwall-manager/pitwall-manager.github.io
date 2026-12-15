import { useMemo, useRef } from 'react';
import { mulberry32, hash32 } from '../core/jitter';

/** 인쇄된 네모 + 손으로 그은 체크 (그려지는 애니메이션) */
export function CheckBox({ checked, onToggle, seedKey }: { checked: boolean; onToggle: () => void; seedKey: string }) {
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
        onToggle();
      }}
    >
      <span className="checkbox-box" />
      {checked && (
        <svg className="checkbox-mark" viewBox="0 0 16 16" overflow="visible">
          <path d={d} pathLength={1} />
        </svg>
      )}
    </button>
  );
}
