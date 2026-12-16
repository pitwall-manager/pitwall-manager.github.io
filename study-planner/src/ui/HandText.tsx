import { memo } from 'react';
import { glyphJitter } from '../core/jitter';

/** 글자마다 미세하게 기울고 흔들리는 손글씨 */
export const HandText = memo(function HandText({ text, seed }: { text: string; seed: number }) {
  return (
    <>
      {Array.from(text).map((ch, i) => {
        const g = glyphJitter(seed, i, ch);
        return (
          <span
            key={i}
            className="g"
            style={{
              transform: `translate(${g.dx.toFixed(2)}px, ${g.dy.toFixed(2)}px) rotate(${g.rot.toFixed(2)}deg) scale(${g.scale.toFixed(3)})`,
            }}
          >
            {ch}
          </span>
        );
      })}
    </>
  );
});
