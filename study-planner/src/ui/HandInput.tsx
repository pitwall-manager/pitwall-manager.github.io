import { useEffect, useMemo, useRef, useState } from 'react';
import { hash32 } from '../core/jitter';
import { HandText } from './HandText';

interface Props {
  value: string;
  onSave: (v: string) => void;
  /** 흔들림 모양을 고정하는 키 (칸마다 다르게) */
  seedKey: string;
  className?: string;
  maxLength?: number;
  ariaLabel?: string;
}

/**
 * 실제 입력은 투명한 <input>이 받고, 보이는 글씨는 그 아래 손글씨 레이어가 그린다.
 * 같은 폰트/크기/여백이라 커서 위치가 글씨와 맞는다.
 */
export function HandInput({ value, onSave, seedKey, className, maxLength = 80, ariaLabel }: Props) {
  const [local, setLocal] = useState(value);
  const [scroll, setScroll] = useState(0);
  const focused = useRef(false);
  const latest = useRef(value);
  const timer = useRef<number | undefined>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  const seed = useMemo(() => hash32(seedKey), [seedKey]);

  useEffect(() => {
    if (!focused.current) {
      setLocal(value);
      latest.current = value;
    }
  }, [value]);

  const flush = () => {
    if (timer.current !== undefined) {
      clearTimeout(timer.current);
      timer.current = undefined;
      onSaveRef.current(latest.current);
    }
  };
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  useEffect(() => flush, []); // 언마운트 시 저장

  const syncScroll = () => setScroll(inputRef.current?.scrollLeft ?? 0);

  return (
    <label className={`hand-field ${className ?? ''}`}>
      <span className="hand-ink" aria-hidden style={{ transform: `translateX(${-scroll}px)` }}>
        <HandText text={local} seed={seed} />
      </span>
      <input
        ref={inputRef}
        value={local}
        maxLength={maxLength}
        aria-label={ariaLabel}
        autoComplete="off"
        spellCheck={false}
        onFocus={() => (focused.current = true)}
        onChange={(e) => {
          const v = e.target.value;
          setLocal(v);
          latest.current = v;
          clearTimeout(timer.current);
          timer.current = window.setTimeout(() => {
            timer.current = undefined;
            onSaveRef.current(latest.current);
          }, 400);
          requestAnimationFrame(syncScroll);
        }}
        onSelect={syncScroll}
        onKeyUp={syncScroll}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) (e.target as HTMLInputElement).blur();
        }}
        onBlur={(e) => {
          focused.current = false;
          flush();
          e.target.scrollLeft = 0;
          setScroll(0);
        }}
      />
    </label>
  );
}
