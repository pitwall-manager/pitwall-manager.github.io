import { memo, useCallback, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { SECTION_ORDER, type PageRef } from '../core/periods';
import { clampCorner, easeInOut, easeOut, foldGeometry, polygonCss, type Pt } from '../core/flip';
import { getPrefs, setPrefs } from '../data/prefs';
import { playFlip, vibrate } from './feel';
import { PAGE_H, PAGE_W } from './layout';

const W = PAGE_W;
const H = PAGE_H;
const EDGE = 38; // 넘김은 페이지 가장자리 이 폭 안에서만 시작

type Side = 'single' | 'left' | 'right';

interface Flip {
  kind: 'curl' | 'reverse'; // reverse: 한 장 모드에서 이전 장을 왼쪽에서 덮어오기
  mirror: boolean; // 양면 모드의 '이전' (왼쪽 장을 오른쪽으로 넘김)
  origin: number; // 넘기는 장의 x (설계 좌표)
  cy: number;
  P: Pt;
  current: { ref: PageRef; side: Side };
  back: { ref: PageRef; side: Side; showThrough: boolean };
  under: { ref: PageRef; side: Side };
  still?: { ref: PageRef; side: Side }; // 움직이지 않는 반대쪽 장
  target: PageRef;
}

export type RenderPage = (ref: PageRef, side: Side, interactive: boolean) => React.ReactNode;
export type { Side };

const at = (r: PageRef, d: number): PageRef => ({ section: r.section, index: r.index + d });
const same = (a: PageRef, b: PageRef) => a.section === b.section && a.index === b.index;

export interface FlipBookHandle {
  flip: (dir: 1 | -1) => void;
  flipTo: (ref: PageRef) => void;
}

interface Props {
  anchor: PageRef;
  onAnchor: (r: PageRef) => void;
  spread: boolean;
  scale: number;
  renderPage: RenderPage;
  onToast: (msg: string) => void;
  ref?: Ref<FlipBookHandle>;
}

/** 넘김 애니메이션용 정적 사본 (입력 안 됨) */
const PageCopy = memo(function PageCopy({ section, index, side, render }: { section: PageRef['section']; index: number; side: Side; render: RenderPage }) {
  return <>{render({ section, index }, side, false)}</>;
});

function FlipLayer({ f, render }: { f: Flip; render: RenderPage }) {
  const copy = (x: { ref: PageRef; side: Side }) => <PageCopy section={x.ref.section} index={x.ref.index} side={x.side} render={render} />;
  const g = foldGeometry(W, H, f.cy, f.P);
  const K = f.mirror ? 'scaleX(-1)' : undefined; // 거울 좌표계 안에서 글씨가 바로 보이도록
  // 뒷면: 대칭이동으로 뒤집히므로 미리 뒤집어 둔다 (비침은 뒤집힌 채로 보여야 하므로 그대로)
  const backT = f.back.showThrough ? K : f.mirror ? undefined : 'scaleX(-1)';
  const L = g ? Math.max(20, g.dist / 2) : 1;
  const shadowLen = g ? Math.min(60, g.dist * 0.45) : 1;
  return (
    <div className="flip" style={{ left: f.origin, transform: f.mirror ? 'scaleX(-1)' : undefined }}>
      <div className="flip-slot" style={{ transform: K }}>
        {copy(f.under)}
      </div>
      {g && (
        <>
          <div className="flip-slot" style={{ transform: K, clipPath: polygonCss(g.flat) }}>
            {copy(f.current)}
          </div>
          {/* 넘어가는 면 아래 드리우는 그림자 */}
          <svg className="flip-svg" width={W} height={H}>
            <defs>
              <linearGradient id="flip-under" gradientUnits="userSpaceOnUse" x1={g.M.x} y1={g.M.y} x2={g.M.x + g.n.x * shadowLen} y2={g.M.y + g.n.y * shadowLen}>
                <stop offset="0" stopColor="rgba(40,25,10,0.38)" />
                <stop offset="1" stopColor="rgba(40,25,10,0)" />
              </linearGradient>
            </defs>
            <polygon points={g.flap.map((p) => `${p.x},${p.y}`).join(' ')} fill="url(#flip-under)" />
          </svg>
          <div className="flip-flap-shadow">
            <div className="flip-flap" style={{ transform: `matrix(${g.matrix.map((v) => v.toFixed(5)).join(',')})`, clipPath: polygonCss(g.flap) }}>
              <div className={`flip-slot ${f.back.showThrough ? 'is-showthrough' : ''}`} style={{ transform: backT }}>
                {f.back.showThrough ? (
                  <div className="page page--single flip-backpaper">
                    <div className="page-paper" />
                    <div className="flip-ghost">{copy(f.back)}</div>
                  </div>
                ) : (
                  copy(f.back)
                )}
              </div>
              {/* 휨: 접힌 선 쪽은 어둡고, 조금 떨어진 곳은 빛을 받아 밝게 */}
              <svg className="flip-svg" width={W} height={H}>
                <defs>
                  <linearGradient id="flip-curl" gradientUnits="userSpaceOnUse" x1={g.M.x} y1={g.M.y} x2={g.M.x + g.n.x * L} y2={g.M.y + g.n.y * L}>
                    <stop offset="0" stopColor="rgba(60,40,20,0.30)" />
                    <stop offset="0.12" stopColor="rgba(255,250,240,0.30)" />
                    <stop offset="0.35" stopColor="rgba(255,250,240,0.10)" />
                    <stop offset="0.8" stopColor="rgba(60,40,20,0)" />
                    <stop offset="1" stopColor="rgba(60,40,20,0.10)" />
                  </linearGradient>
                </defs>
                <rect width={W} height={H} fill="url(#flip-curl)" />
              </svg>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function FlipBook({ anchor, onAnchor, spread, scale, renderPage, onToast, ref }: Props) {
  const [flipState, setFlip] = useState<Flip | null>(null);
  const [simpleAnim, setSimpleAnim] = useState<'next' | 'prev' | null>(null);
  const busy = useRef(false);
  const nbRef = useRef<HTMLDivElement>(null);
  const step = spread ? 2 : 1;

  const simple = () => getPrefs().flip === 'simple';

  /** 넘김 설정 만들기 */
  const makeFlip = useCallback((dir: 1 | -1, cy: number, from: PageRef = anchor, to?: PageRef): Flip => {
    const target = to ?? at(from, dir * step);
    if (spread) {
      if (dir === 1) {
        return {
          kind: 'curl', mirror: false, origin: W, cy, P: { x: W, y: cy }, target,
          still: { ref: from, side: 'left' },
          current: { ref: at(from, 1), side: 'right' },
          back: { ref: target, side: 'left', showThrough: false },
          under: { ref: at(target, 1), side: 'right' },
        };
      }
      return {
        kind: 'curl', mirror: true, origin: 0, cy, P: { x: W, y: cy }, target,
        still: { ref: at(from, 1), side: 'right' },
        current: { ref: from, side: 'left' },
        back: { ref: at(target, 1), side: 'right', showThrough: false },
        under: { ref: target, side: 'left' },
      };
    }
    if (dir === 1) {
      return {
        kind: 'curl', mirror: false, origin: 0, cy, P: { x: W, y: cy }, target,
        current: { ref: from, side: 'single' },
        back: { ref: from, side: 'single', showThrough: true },
        under: { ref: target, side: 'single' },
      };
    }
    return {
      kind: 'reverse', mirror: false, origin: 0, cy, P: { x: -W, y: cy }, target,
      current: { ref: target, side: 'single' },
      back: { ref: target, side: 'single', showThrough: true },
      under: { ref: from, side: 'single' },
    };
  }, [anchor, spread, step]);

  /** P를 목표로 움직이는 애니메이션. 프레임 시간을 재서 느린 기기는 간단한 넘김으로 전환 */
  const animate = (f: Flip, to: Pt, ms: number, arc = 0) =>
    new Promise<Flip>((resolve) => {
      const from = f.P;
      const t0 = performance.now();
      let last = t0;
      const frames: number[] = [];
      const tick = (t: number) => {
        frames.push(t - last);
        last = t;
        const k = Math.min(1, (t - t0) / ms);
        const e = arc ? easeInOut(k) : easeOut(k);
        const lift = arc * Math.sin(Math.PI * k);
        const P = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e - (f.cy > 0 ? lift : -lift) };
        f = { ...f, P };
        setFlip(f);
        if (k < 1) requestAnimationFrame(tick);
        else {
          if (frames.length > 8 && getPrefs().flip === 'auto') {
            const avg = frames.slice(2).reduce((a, b) => a + b, 0) / (frames.length - 2);
            if (avg > 34) {
              setPrefs({ flip: 'simple' });
              onToast('이 기기에 맞춰 간단한 넘김으로 바꿨어요 (설정에서 변경)');
            }
          }
          resolve(f);
        }
      };
      requestAnimationFrame(tick);
    });

  const endOf = (f: Flip): Pt => (f.kind === 'reverse' ? { x: W, y: f.cy } : { x: -W, y: f.cy });
  const startOf = (f: Flip): Pt => (f.kind === 'reverse' ? { x: -W, y: f.cy } : { x: W, y: f.cy });

  const runSimple = async (dir: 1 | -1, target: PageRef) => {
    playFlip(true);
    onAnchor(target);
    setSimpleAnim(dir === 1 ? 'next' : 'prev');
    await new Promise((r) => setTimeout(r, 260));
    setSimpleAnim(null);
  };

  /** 자동 넘김 (화살표 키 / 탭 / 인덱스 이동) */
  const autoFlip = async (dir: 1 | -1, from: PageRef, to?: PageRef, ms = 560) => {
    const target = to ?? at(from, dir * step);
    if (simple()) return runSimple(dir, target);
    let f = makeFlip(dir, H, from, target);
    setFlip(f);
    playFlip(ms < 300);
    f = await animate(f, endOf(f), ms, H * 0.16);
    onAnchor(f.target);
    setFlip(null);
  };

  const flip = async (dir: 1 | -1) => {
    if (busy.current) return;
    busy.current = true;
    try {
      await autoFlip(dir, anchor);
    } finally {
      busy.current = false;
    }
  };

  /** 멀리 이동 / 다른 섹션: 여러 장 촤르륵 */
  const flipTo = async (target: PageRef) => {
    if (busy.current || same(target, anchor)) return;
    const cross = target.section !== anchor.section;
    const dist = target.index - anchor.index;
    const dir: 1 | -1 = cross
      ? SECTION_ORDER.indexOf(target.section) > SECTION_ORDER.indexOf(anchor.section) ? 1 : -1
      : dist > 0 ? 1 : -1;
    busy.current = true;
    try {
      if (!cross && Math.abs(dist) <= step) return await autoFlip(dir, anchor, target);
      if (simple()) return await runSimple(dir, target);
      const n = cross ? 4 : Math.min(6, Math.ceil(Math.abs(dist) / step));
      let from = anchor;
      for (let i = 1; i <= n; i++) {
        let to: PageRef;
        if (i === n) to = target;
        else if (cross) to = i <= n / 2 ? at(anchor, dir * step * i) : at(target, -dir * step * (n - i));
        else to = at(anchor, Math.round((dist * i) / n / step) * step);
        if (same(to, from)) continue;
        await autoFlip(dir, from, to, i === n ? 420 : 150);
        from = to;
      }
    } finally {
      busy.current = false;
    }
  };

  useImperativeHandle(ref, () => ({ flip, flipTo }));

  // ── 손가락/마우스로 가장자리 잡고 넘기기 ──
  const drag = useRef<{ id: number; dir: 1 | -1; sx: number; sy: number; t: number; vx: number; lastX: number; lastT: number; f: Flip | null } | null>(null);

  const toDesign = (e: { clientX: number; clientY: number }) => {
    const r = nbRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  };
  // 넘기는 장의 좌표계 (제본선 x=0)
  const toLocal = (p: Pt, f: Flip): Pt => ({ x: f.mirror ? W - p.x : p.x - f.origin, y: p.y });

  const onEdgeDown = (dir: 1 | -1) => (e: React.PointerEvent) => {
    if (e.pointerType === 'pen' || busy.current || e.button !== 0) return; // 펜은 필기 전용
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const p = toDesign(e);
    drag.current = { id: e.pointerId, dir, sx: p.x, sy: p.y, t: e.timeStamp, vx: 0, lastX: p.x, lastT: e.timeStamp, f: null };
  };

  const onEdgeMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const p = toDesign(e);
    const dt = Math.max(1, e.timeStamp - d.lastT);
    d.vx = 0.7 * d.vx + 0.3 * ((p.x - d.lastX) / dt);
    d.lastX = p.x;
    d.lastT = e.timeStamp;
    if (simple()) return;
    if (!d.f) {
      if (Math.hypot(p.x - d.sx, p.y - d.sy) < 6) return;
      busy.current = true;
      d.f = makeFlip(d.dir, d.sy < H / 2 ? 0 : H);
    }
    const f = d.f;
    const s = toLocal({ x: d.sx, y: d.sy }, f);
    const c = toLocal(p, f);
    const raw = f.kind === 'reverse'
      ? { x: -W + 2 * (c.x - s.x), y: f.cy + (c.y - s.y) }
      : { x: W + (c.x - s.x), y: f.cy + (c.y - s.y) };
    d.f = { ...f, P: clampCorner(raw, W, H, f.cy) };
    setFlip(d.f);
  };

  const onEdgeUp = async (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const p = toDesign(e);
    const dx = p.x - d.sx;
    if (!d.f) {
      const tap = Math.hypot(dx, p.y - d.sy) < 6;
      const swipe = simple() && Math.abs(dx) > 30 && Math.sign(dx) === -d.dir;
      if (tap || swipe) await flip(d.dir);
      return;
    }
    let f = d.f;
    const vLocal = f.mirror ? -d.vx : d.vx; // 넘기는 장 좌표계 속도
    const threshold = spread ? 0 : W * 0.5;
    const commit = f.kind === 'reverse'
      ? f.P.x > 0 || vLocal > 0.5
      : f.P.x < threshold || vLocal < -0.5;
    const to = commit ? endOf(f) : startOf(f);
    const remain = Math.abs(to.x - f.P.x) / (2 * W);
    if (commit) {
      playFlip();
      vibrate(8);
    }
    f = await animate(f, to, Math.max(160, 520 * remain));
    if (commit) onAnchor(f.target);
    setFlip(null);
    busy.current = false;
  };

  const edgeProps = (dir: 1 | -1) => ({
    onPointerDown: onEdgeDown(dir),
    onPointerMove: onEdgeMove,
    onPointerUp: onEdgeUp,
    onPointerCancel: onEdgeUp,
  });

  const pagesW = spread ? W * 2 : W;
  const live = (ref: PageRef, side: Side) => <div key={`${side}-${ref.section}-${ref.index}`} className="live-slot">{renderPage(ref, side, true)}</div>;

  return (
    <div ref={nbRef} className={`notebook-pages ${simpleAnim ? `simple-${simpleAnim}` : ''}`} style={{ width: pagesW, height: H }}>
      {flipState ? (
        <>
          {flipState.still && <PageCopy section={flipState.still.ref.section} index={flipState.still.ref.index} side={flipState.still.side} render={renderPage} />}
          <FlipLayer f={flipState} render={renderPage} />
        </>
      ) : spread ? (
        <>
          {live(anchor, 'left')}
          {live(at(anchor, 1), 'right')}
        </>
      ) : (
        live(anchor, 'single')
      )}
      {spread && <div className="spread-gutter" />}
      <div className="flip-edge flip-edge--prev" style={{ left: spread ? -6 : -4, width: spread ? EDGE : 26 }} {...edgeProps(-1)} />
      <div className="flip-edge flip-edge--next" style={{ left: pagesW - EDGE + 4, width: EDGE }} {...edgeProps(1)} />
    </div>
  );
}
