import { useEffect } from 'react';

/** 책상 위에 올려놓은 종이 카드 형태의 시트 */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="sheet paper-card" role="dialog" aria-label={title}>
        <div className="sheet-tape" />
        <header className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="sheet-close" onClick={onClose} aria-label="닫기">×</button>
        </header>
        <div className="sheet-body">{children}</div>
      </section>
    </div>
  );
}
