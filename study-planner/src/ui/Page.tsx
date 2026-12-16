import { DecoLayer } from './DecoLayer';

/** 종이 한 장. side: 제본선이 어느 쪽에 있는지. deco: 꾸미기 레이어 페이지 키 */
export function Page({ side, children, deco, interactive = true }: { side: 'single' | 'left' | 'right'; children: React.ReactNode; deco?: string; interactive?: boolean }) {
  return (
    <div className={`page page--${side}`}>
      <div className="page-paper" />
      <div className="page-inner" />
      <div className="page-binding" />
      <div className="page-content">
        {children}
        {deco && <DecoLayer page={deco} interactive={interactive} />}
      </div>
    </div>
  );
}
