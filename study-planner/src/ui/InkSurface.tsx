import { getStroke } from 'perfect-freehand';
import { memo, useEffect, useRef, useState } from 'react';
import { PEN_INKS } from '../assets/registry';
import type { DateKey } from '../core/day';
import { hitsStroke, type InkPoint } from '../core/ink';
import type { InkStroke, Stroke } from '../data/db';
import { addStroke, endEraseGesture, eraseStrokes } from '../data/ink';
import { getPrefs } from '../data/prefs';
import { getDecoUi } from '../data/deco';
import { CONTENT_W } from './layout';

const BASE_SIZE = 2.7;

export function pathFromStroke(s: InkStroke, last = true): string {
  const outline = getStroke(s.points, {
    size: s.size,
    thinning: s.pen ? 0.62 : 0.5,
    smoothing: 0.55,
    streamline: 0.4,
    simulatePressure: !s.pen,
    last,
    start: { taper: s.pen ? 0 : 2 },
    end: { taper: s.pen ? 0 : 3 },
  });
  if (outline.length < 2) return '';
  const avg = (a: number, b: number) => ((a + b) / 2).toFixed(2);
  let d = `M${outline[0][0].toFixed(2)},${outline[0][1].toFixed(2)} Q`;
  for (let i = 0; i < outline.length; i++) {
    const [x0, y0] = outline[i];
    const [x1, y1] = outline[(i + 1) % outline.length];
    d += `${x0.toFixed(2)},${y0.toFixed(2)} ${avg(x0, x1)},${avg(y0, y1)} `;
  }
  return d + 'Z';
}

const pathCache = new WeakMap<InkStroke, string>();
const cachedPath = (s: InkStroke) => {
  let d = pathCache.get(s);
  if (d === undefined) {
    d = pathFromStroke(s);
    pathCache.set(s, d);
  }
  return d;
};

const InkPaths = memo(function InkPaths({ strokes, writing }: { strokes: Stroke[]; writing: Map<string, number> }) {
  return (
    <>
      {strokes.map((s) => {
        const order = writing.get(s.id);
        return (
          <path
            key={s.id}
            d={cachedPath(s.stroke)}
            fill={s.stroke.color}
            className={order !== undefined ? 'ink-writing' : undefined}
            style={order !== undefined ? { animationDelay: `${order * 90}ms` } : undefined}
          />
        );
      })}
    </>
  );
});

/**
 * 페이지 본문 위의 필기 레이어.
 * - '필기'를 켜면 펜슬/S펜·손가락·마우스 모두 필기, 끄면 모든 입력이 아래로 통과 → 글자 입력, 체크
 * - 필기 중에도 버튼(체크박스 등)을 톡 누르면 버튼이 눌린다
 */
export function InkSurface({
  date, strokes, interactive, writing, children,
}: { date: DateKey; strokes: Stroke[]; interactive: boolean; writing: Map<string, number>; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState<InkStroke | null>(null);
  const g = useRef<{
    id: number; points: InkPoint[]; erasing: boolean; pen: boolean; color: string; moved: boolean;
    x0: number; y0: number; t0: number; target: Element | null; captured: boolean; raf: number;
  } | null>(null);
  const strokesRef = useRef(strokes);
  strokesRef.current = strokes;

  // iPad: 펜슬로 입력칸 위에 쓸 때 Scribble(손글씨→텍스트) 대신 필기가 되도록
  useEffect(() => {
    const el = ref.current;
    if (!el || !interactive) return;
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0] as Touch & { touchType?: string };
      if (t?.touchType === 'stylus' && getPrefs().ink) e.preventDefault();
    };
    el.addEventListener('touchstart', onTouch, { passive: false });
    return () => el.removeEventListener('touchstart', onTouch);
  }, [interactive]);

  const toLocal = (e: { clientX: number; clientY: number }) => {
    const r = ref.current!.getBoundingClientRect();
    const k = r.width / CONTENT_W;
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
  };

  const eraseAt = (x: number, y: number) => {
    const hit = strokesRef.current.filter((s) => hitsStroke(s.stroke.points, x, y, 6));
    if (hit.length) {
      strokesRef.current = strokesRef.current.filter((s) => !hit.includes(s));
      eraseStrokes(hit);
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (!interactive || getDecoUi().on) return;
    const prefs = getPrefs();
    if (!prefs.ink) return;
    const isPen = e.pointerType === 'pen';
    const penEraser = isPen && (e.button === 5 || (e.buttons & 32) !== 0);
    if (e.button !== 0 && !penEraser) return;
    if ((e.target as Element).closest('.no-ink')) return; // 옮겨쓰기 카드 등
    e.preventDefault(); // 입력칸 포커스 / 호환 마우스 이벤트 막기
    e.stopPropagation();
    const { x, y } = toLocal(e);
    g.current = {
      id: e.pointerId, points: [[x, y, isPen ? e.pressure || 0.5 : 0.5]],
      erasing: penEraser || prefs.tool === 'eraser', pen: isPen,
      color: PEN_INKS[prefs.penInk].ink, moved: false, x0: e.clientX, y0: e.clientY, t0: e.timeStamp,
      target: e.target as Element, captured: false, raf: 0,
    };
    if (g.current.erasing) eraseAt(x, y);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const s = g.current;
    if (!s || s.id !== e.pointerId) return;
    e.preventDefault();
    if (!s.moved && Math.hypot(e.clientX - s.x0, e.clientY - s.y0) > 3) {
      s.moved = true;
      ref.current!.setPointerCapture(e.pointerId);
      s.captured = true;
    }
    const events = (e.nativeEvent.getCoalescedEvents?.() ?? []).length ? e.nativeEvent.getCoalescedEvents() : [e.nativeEvent];
    for (const ev of events) {
      const { x, y } = toLocal(ev);
      if (s.erasing) eraseAt(x, y);
      else s.points.push([x, y, s.pen ? ev.pressure || 0.5 : 0.5]);
    }
    if (!s.erasing && !s.raf) {
      s.raf = requestAnimationFrame(() => {
        s.raf = 0;
        if (g.current === s) setLive({ points: [...s.points], color: s.color, size: BASE_SIZE, pen: s.pen });
      });
    }
  };

  const finish = (e: React.PointerEvent, cancel: boolean) => {
    const s = g.current;
    if (!s || s.id !== e.pointerId) return;
    g.current = null;
    cancelAnimationFrame(s.raf);
    setLive(null);
    if (s.erasing) {
      endEraseGesture();
      return;
    }
    if (cancel) return;
    const tap = !s.moved && e.timeStamp - s.t0 < 300;
    // 펜으로 버튼 톡 → 버튼 동작 (click 이벤트가 그대로 간다). 점 획은 남기지 않음
    if (tap && s.target?.closest('button')) return;
    // 손가락/마우스로 입력칸을 톡 → 필기 중이어도 바로 글자 입력 (펜 톡은 점으로 남김)
    const field = tap && !s.pen ? s.target?.closest<HTMLInputElement>('input, textarea') : null;
    if (field) {
      field.focus();
      return;
    }
    if (s.moved) {
      // 드래그 끝에 생기는 click은 막기
      const block = (ev: MouseEvent) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      window.addEventListener('click', block, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', block, { capture: true }), 50);
    }
    addStroke(date, { points: s.points, color: s.color, size: BASE_SIZE, pen: s.pen });
  };

  return (
    <div
      ref={ref}
      className={`ink-surface ${interactive ? 'is-interactive' : ''}`}
      onPointerDownCapture={onPointerDown}
      onPointerMoveCapture={onPointerMove}
      onPointerUpCapture={(e) => finish(e, false)}
      onPointerCancelCapture={(e) => finish(e, true)}
    >
      {children}
      <svg className="ink-layer" width={CONTENT_W} height="100%" overflow="visible" aria-hidden>
        <InkPaths strokes={strokes} writing={writing} />
        {live && <path d={pathFromStroke(live, false)} fill={live.color} />}
      </svg>
    </div>
  );
}
