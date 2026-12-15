import { useImperativeHandle, useRef, useState, type Ref } from 'react';
import { SECTION_ORDER, type PageRef } from '../core/periods';
import { playFlip } from './feel';
import { PAGE_H, PAGE_W } from './layout';

export type Side = 'single' | 'left' | 'right';
export type RenderPage = (ref: PageRef, side: Side, interactive: boolean) => React.ReactNode;

export interface PagerHandle {
  /** 이전/다음 (양면이면 2장씩) */
  go: (dir: 1 | -1) => void;
  /** 특정 페이지로 바로 */
  goTo: (ref: PageRef) => void;
}

interface Props {
  anchor: PageRef;
  onAnchor: (r: PageRef) => void;
  spread: boolean;
  renderPage: RenderPage;
  ref?: Ref<PagerHandle>;
}

const at = (r: PageRef, d: number): PageRef => ({ section: r.section, index: r.index + d });
const same = (a: PageRef, b: PageRef) => a.section === b.section && a.index === b.index;

/** 페이지 보기: 버튼/키로 넘기고, 바뀔 때는 짧게 미끄러지는 효과만 */
export function Pager({ anchor, onAnchor, spread, renderPage, ref }: Props) {
  const [anim, setAnim] = useState<{ dir: 'next' | 'prev'; n: number } | null>(null);
  const n = useRef(0);
  const step = spread ? 2 : 1;

  const show = (target: PageRef, dir: 1 | -1) => {
    playFlip(true);
    onAnchor(target);
    setAnim({ dir: dir === 1 ? 'next' : 'prev', n: ++n.current });
  };

  useImperativeHandle(ref, () => ({
    go: (dir) => show(at(anchor, dir * step), dir),
    goTo: (target) => {
      if (same(target, anchor)) return;
      const dir: 1 | -1 = target.section !== anchor.section
        ? (SECTION_ORDER.indexOf(target.section) > SECTION_ORDER.indexOf(anchor.section) ? 1 : -1)
        : (target.index > anchor.index ? 1 : -1);
      show(target, dir);
    },
  }));

  const live = (r: PageRef, side: Side) => <div key={`${side}-${r.section}-${r.index}`} className="live-slot">{renderPage(r, side, true)}</div>;

  return (
    <div
      className={`notebook-pages ${anim ? `simple-${anim.dir}` : ''}`}
      style={{ width: spread ? PAGE_W * 2 : PAGE_W, height: PAGE_H }}
    >
      {spread ? <>{live(anchor, 'left')}{live(at(anchor, 1), 'right')}</> : live(anchor, 'single')}
      {spread && <div className="spread-gutter" />}
    </div>
  );
}
