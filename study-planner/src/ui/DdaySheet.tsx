import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { ddayLabel, todayKey } from '../core/day';
import { db, type PlanEvent } from '../data/db';
import { addEvent, removeEvent } from '../data/repo';
import { Sheet } from './Sheet';

const KINDS: { id: PlanEvent['kind']; label: string }[] = [
  { id: 'exam', label: '시험' },
  { id: 'assessment', label: '수행평가' },
  { id: 'schedule', label: '일정' },
];

/** D-day 일정 (월간 페이지 일정과 같은 events 테이블) */
export function DdaySheet({ onClose }: { onClose: () => void }) {
  const today = todayKey();
  const list = useLiveQuery(() => db.events.where('date').aboveOrEqual(today).sortBy('date'), [today]) ?? [];
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [kind, setKind] = useState<PlanEvent['kind']>('exam');

  return (
    <Sheet title="D-day" onClose={onClose}>
      <form
        className="dday-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim() || !date) return;
          addEvent({ title: title.trim(), date, kind, dday: true });
          setTitle('');
        }}
      >
        <select value={kind} onChange={(e) => setKind(e.target.value as PlanEvent['kind'])}>
          {KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
        </select>
        <input placeholder="예: 기말고사" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} />
        <button type="submit" className="ink-btn">적기</button>
      </form>
      <ul className="dday-list">
        {list.map((e) => (
          <li key={e.id}>
            <span className="dday-badge">{ddayLabel(e.date, today)}</span>
            <span className="dday-title">{e.title}</span>
            <span className="print print-tiny">{e.date} · {KINDS.find((k) => k.id === e.kind)?.label}</span>
            <button type="button" className="link-btn" onClick={() => removeEvent(e.id)}>지우기</button>
          </li>
        ))}
        {list.length === 0 && <li className="sheet-note">아직 적힌 일정이 없어요. 가장 가까운 일정이 일간 페이지 D-day 칸에 표시돼요.</li>}
      </ul>
    </Sheet>
  );
}
