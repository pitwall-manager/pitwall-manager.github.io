/** 종이 한 장. side: 제본선이 어느 쪽에 있는지 */
export function Page({ side, children }: { side: 'single' | 'left' | 'right'; children: React.ReactNode }) {
  return (
    <div className={`page page--${side}`}>
      <div className="page-paper" />
      <div className="page-binding" />
      <div className="page-content">{children}</div>
    </div>
  );
}
