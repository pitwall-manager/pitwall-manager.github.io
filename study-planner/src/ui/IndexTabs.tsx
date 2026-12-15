import type { Section } from '../core/periods';

const TABS: { id: Section; label: string; color: string }[] = [
  { id: 'month', label: '월간', color: 'var(--tab-1)' },
  { id: 'week', label: '주간', color: 'var(--tab-2)' },
  { id: 'day', label: '일간', color: 'var(--tab-3)' },
  { id: 'stats', label: '통계', color: 'var(--tab-4)' },
];

/** 노트 오른쪽에 붙은 인덱스 탭 */
export function IndexTabs({
  active, onSelect, onSettings, onCover,
}: { active: Section; onSelect: (s: Section) => void; onSettings: () => void; onCover: () => void }) {
  return (
    <nav className="index-tabs" aria-label="인덱스">
      <button type="button" className="index-tab index-tab--cover" style={{ ['--tab-color' as string]: '#b8905f' }} onClick={onCover}>
        <span>표지</span>
      </button>
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          className={`index-tab ${active === t.id ? 'is-active' : ''}`}
          style={{ ['--tab-color' as string]: t.color }}
          onClick={() => onSelect(t.id)}
        >
          <span>{t.label}</span>
        </button>
      ))}
      <button type="button" className="index-tab index-tab--settings" style={{ ['--tab-color' as string]: 'var(--tab-5)' }} onClick={onSettings}>
        <span>설정</span>
      </button>
    </nav>
  );
}
