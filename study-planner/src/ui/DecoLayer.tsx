import { useRef, useState } from 'react';
import { STICKERS, TAPES, type TapePattern } from '../assets/stickers';
import { hash32 } from '../core/jitter';
import type { Decoration, InkStroke } from '../data/db';
import { addDeco, decoStore, getDecoUi, saveDeco, setDecoUi, useDecoUi } from '../data/deco';
import { getPrefs } from '../data/prefs';
import { PEN_INKS } from '../assets/registry';
import { HandText } from './HandText';
import { pathFromStroke } from './InkSurface';
import { CONTENT_W } from './layout';

type Pt = { x: number; y: number };

export interface TapeContent { pattern: TapePattern; length: number }
export interface PostitContent { color: string; text: string }
export interface DrawingContent { d: string; w: number; h: number; color: string }
export interface PhotoContent { src: string; caption: string }
export interface TextContent { text: string; color: string }
export interface StickerContent { name?: string; src?: string }

/** 꾸미기 요소 하나 (기본 크기, scale/rotation은 바깥에서) */
export function DecoItem({ d }: { d: Decoration }) {
  switch (d.kind) {
    case 'sticker': {
      const c = d.content as StickerContent;
      return c.src
        ? <img className="deco-img" src={c.src} width={86} draggable={false} alt="" />
        : <svg width={86} height={86} viewBox="0 0 100 100" className="deco-sticker">{STICKERS[c.name ?? 'star']?.svg}</svg>;
    }
    case 'tape': {
      const c = d.content as TapeContent;
      return <div className="deco-tape" style={{ width: c.length, background: TAPES[c.pattern]?.css }} />;
    }
    case 'postit': {
      const c = d.content as PostitContent;
      return (
        <div className="deco-postit" style={{ backgroundColor: c.color }}>
          <span className="hand deco-postit-text"><HandText text={c.text} seed={hash32(d.id)} /></span>
        </div>
      );
    }
    case 'drawing': {
      const c = d.content as DrawingContent;
      return <svg width={c.w} height={c.h} className="deco-drawing" overflow="visible"><path d={c.d} fill={c.color} /></svg>;
    }
    case 'photo': {
      const c = d.content as PhotoContent;
      return (
        <div className="deco-polaroid">
          <img src={c.src} alt="" draggable={false} />
          <span className="hand hand-sm"><HandText text={c.caption} seed={hash32(d.id)} /></span>
        </div>
      );
    }
    case 'text': {
      const c = d.content as TextContent;
      return <div className="hand deco-text" style={{ color: c.color }}><HandText text={c.text || '글상자'} seed={hash32(d.id)} /></div>;
    }
  }
  return null;
}

/**
 * 꾸미기 레이어. 평소엔 보기만 하고 입력을 막지 않는다 (pointer-events: none).
 * 꾸미기 모드에서만: 끌어서 이동 / 두 손가락 회전·크기 / 손잡이(마우스) / 자유 드로잉.
 */
export function DecoLayer({ page, interactive }: { page: string; interactive: boolean }) {
  const items = decoStore.use(page) ?? [];
  const ui = useDecoUi();
  const active = interactive && ui.on;
  const ref = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState<Decoration | null>(null); // 제스처 중 미리보기
  const [ink, setInk] = useState<InkStroke | null>(null);
  const g = useRef<{
    item: Decoration; before: Decoration; pts: Map<number, Pt>; mode: 'move' | 'handle';
    base: { pts: Pt[]; item: Decoration };
  } | null>(null);
  const draw = useRef<{ id: number; points: [number, number, number][] } | null>(null);

  const local = (e: { clientX: number; clientY: number }): Pt => {
    const r = ref.current!.getBoundingClientRect();
    const k = r.width / CONTENT_W;
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
  };

  const rebase = () => {
    const s = g.current!;
    s.base = { pts: [...s.pts.values()], item: s.item };
  };

  const onItemDown = (d: Decoration, mode: 'move' | 'handle') => (e: React.PointerEvent) => {
    if (!active || getDecoUi().tool === 'draw') return;
    e.stopPropagation();
    e.preventDefault();
    ref.current!.setPointerCapture(e.pointerId);
    setDecoUi({ selected: d.id, target: page });
    if (!g.current || g.current.item.id !== d.id) {
      g.current = { item: d, before: d, pts: new Map(), mode, base: { pts: [], item: d } };
    }
    g.current.mode = mode;
    g.current.pts.set(e.pointerId, local(e));
    rebase();
  };

  const onDown = (e: React.PointerEvent) => {
    if (!active) return;
    setDecoUi({ target: page });
    if (getDecoUi().tool === 'draw') {
      ref.current!.setPointerCapture(e.pointerId);
      const p = local(e);
      draw.current = { id: e.pointerId, points: [[p.x, p.y, e.pointerType === 'pen' ? e.pressure || 0.5 : 0.5]] };
      return;
    }
    setDecoUi({ selected: null });
  };

  const onMove = (e: React.PointerEvent) => {
    if (draw.current && draw.current.id === e.pointerId) {
      const p = local(e);
      draw.current.points.push([p.x, p.y, e.pointerType === 'pen' ? e.pressure || 0.5 : 0.5]);
      setInk({ points: [...draw.current.points], color: PEN_INKS[getPrefs().penInk].ink, size: 3.2, pen: e.pointerType === 'pen' });
      return;
    }
    const s = g.current;
    if (!s || !s.pts.has(e.pointerId)) return;
    s.pts.set(e.pointerId, local(e));
    const now = [...s.pts.values()];
    const b = s.base;
    const it = b.item;
    let next: Decoration;
    if (s.mode === 'handle') {
      // 마우스: 손잡이를 돌리면 회전, 멀어지면 확대
      const c = { x: it.x, y: it.y };
      const a0 = Math.atan2(b.pts[0].y - c.y, b.pts[0].x - c.x);
      const a1 = Math.atan2(now[0].y - c.y, now[0].x - c.x);
      const d0 = Math.hypot(b.pts[0].x - c.x, b.pts[0].y - c.y);
      const d1 = Math.hypot(now[0].x - c.x, now[0].y - c.y);
      next = { ...it, rotation: it.rotation + ((a1 - a0) * 180) / Math.PI, scale: Math.max(0.25, Math.min(5, it.scale * (d1 / Math.max(1, d0)))) };
    } else if (now.length >= 2 && b.pts.length >= 2) {
      // 두 손가락: 회전 + 크기 + 이동
      const ang = (p: Pt[]) => Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x);
      const dist = (p: Pt[]) => Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y);
      const mid = (p: Pt[]) => ({ x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 });
      const m0 = mid(b.pts), m1 = mid(now);
      next = {
        ...it,
        x: it.x + m1.x - m0.x,
        y: it.y + m1.y - m0.y,
        rotation: it.rotation + ((ang(now) - ang(b.pts)) * 180) / Math.PI,
        scale: Math.max(0.25, Math.min(5, it.scale * (dist(now) / Math.max(1, dist(b.pts))))),
      };
    } else {
      next = { ...it, x: it.x + now[0].x - b.pts[0].x, y: it.y + now[0].y - b.pts[0].y };
    }
    s.item = next;
    setOver(next);
  };

  const onUp = async (e: React.PointerEvent) => {
    const dr = draw.current;
    if (dr && dr.id === e.pointerId) {
      draw.current = null;
      setInk(null);
      if (dr.points.length < 2) return;
      const xs = dr.points.map((p) => p[0]), ys = dr.points.map((p) => p[1]);
      const pad = 6;
      const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad;
      const w = Math.max(...xs) - x0 + pad, h = Math.max(...ys) - y0 + pad;
      const stroke: InkStroke = { points: dr.points.map(([x, y, p]) => [x - x0, y - y0, p]), color: PEN_INKS[getPrefs().penInk].ink, size: 3.2, pen: e.pointerType === 'pen' };
      await addDeco({ page, kind: 'drawing', x: x0 + w / 2, y: y0 + h / 2, rotation: 0, scale: 1, content: { d: pathFromStroke(stroke), w, h, color: stroke.color } satisfies DrawingContent });
      return;
    }
    const s = g.current;
    if (!s || !s.pts.has(e.pointerId)) return;
    s.pts.delete(e.pointerId);
    if (s.pts.size > 0) return rebase();
    g.current = null;
    const changed = s.item.x !== s.before.x || s.item.y !== s.before.y || s.item.rotation !== s.before.rotation || s.item.scale !== s.before.scale;
    if (changed) await saveDeco(s.before, s.item);
    setOver(null);
  };

  return (
    <div
      ref={ref}
      className={`deco-layer ${active ? 'is-active' : ''} ${active && ui.tool === 'draw' ? 'is-draw' : ''}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      {items.map((it) => {
        const d = over?.id === it.id ? over : it;
        const sel = active && ui.selected === it.id;
        return (
          <div
            key={it.id}
            className={`deco ${sel ? 'is-selected' : ''}`}
            style={{ left: d.x, top: d.y, zIndex: d.z, transform: `translate(-50%, -50%) rotate(${d.rotation}deg) scale(${d.scale})` }}
            onPointerDown={onItemDown(it, 'move')}
          >
            <DecoItem d={d} />
            {sel && <span className="deco-handle" style={{ transform: `scale(${1 / d.scale})` }} onPointerDown={onItemDown(it, 'handle')} />}
          </div>
        );
      })}
      {ink && <svg className="deco-live" overflow="visible"><path d={pathFromStroke(ink, false)} fill={ink.color} /></svg>}
    </div>
  );
}
