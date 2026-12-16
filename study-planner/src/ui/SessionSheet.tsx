import { useLiveQuery } from 'dexie-react-hooks';
import { dayTotalMinutes, splitHM } from '../core/aggregate';
import { type DateKey, dayEnd, dayStart, parseKey, todayKey } from '../core/day';
import { hash32 } from '../core/jitter';
import { elapsedMs, hhmm, retime, timeOnLogicalDay } from '../core/timer';
import { db, type Session } from '../data/db';
import { addSession, deleteSession, saveSession } from '../data/timer';
import { HandText } from './HandText';
import { HighlightSwatch } from './Highlight';
import { Sheet } from './Sheet';
import { useNow } from './useNow';

/** 그날의 공부 기록: 과목 / 시작 / 종료 수정, 삭제, 직접 추가 */
export function SessionSheet({ date, onClose }: { date: DateKey; onClose: () => void }) {
  const now = useNow(10_000);
  const subjects = useLiveQuery(() => db.subjects.orderBy('order').toArray(), []) ?? [];
  const list = useLiveQuery(
    () => db.sessions.where('start').between(dayStart(date), dayEnd(date), true, false).sortBy('start'),
    [date],
  ) ?? [];
  const { h, m } = splitHM(dayTotalMinutes(list, date, now));
  const { m: mo, d } = parseKey(date);

  const update = (s: Session, start: string, end: string | null) => {
    const a = timeOnLogicalDay(date, start);
    const b = end === null ? null : timeOnLogicalDay(date, end);
    if (b !== null && b <= a) return;
    saveSession(retime(s, a, b));
  };

  const addManual = () => {
    const live = subjects.find((s) => !s.archived);
    if (!live) return;
    const end = date === todayKey() ? Math.floor(now / 60_000) * 60_000 : timeOnLogicalDay(date, '12:00');
    addSession(live.id, Math.max(dayStart(date), end - 30 * 60_000), end);
  };

  return (
    <Sheet title={`${mo}월 ${d}일 공부 기록`} onClose={onClose}>
      <p className="sheet-note" style={{ marginTop: 4 }}>합계 {h}시간 {m}분 · 타이머 기록에서 자동 계산돼요</p>
      <ul className="session-list">
        {list.map((s) => {
          const subj = subjects.find((x) => x.id === s.subjectId);
          const mins = Math.floor(elapsedMs(s, now) / 60_000);
          return (
            <li key={s.id} className="session-row">
              <div className="session-subjects">
                {subjects.filter((x) => !x.archived || x.id === s.subjectId).map((x) => (
                  <button key={x.id} type="button" className={`session-subj ${x.id === s.subjectId ? 'is-on' : ''}`}
                    onClick={() => saveSession({ ...s, subjectId: x.id })} aria-label={x.name}>
                    <HighlightSwatch color={x.color} width={34} height={12} seedKey={`ss-${x.id}`} />
                    <span className="subject-name"><HandText text={x.name} seed={hash32(x.id)} /></span>
                  </button>
                ))}
              </div>
              <div className="session-times">
                <input type="time" value={hhmm(s.start)} onChange={(e) => e.target.value && update(s, e.target.value, s.end === null ? null : hhmm(s.end))} />
                <span>–</span>
                {s.end === null ? (
                  <span className="session-live">진행 중</span>
                ) : (
                  <input type="time" value={hhmm(s.end)} onChange={(e) => e.target.value && update(s, hhmm(s.start), e.target.value)} />
                )}
                <span className="session-dur">{Math.floor(mins / 60) > 0 ? `${Math.floor(mins / 60)}h ` : ''}{mins % 60}m</span>
                {s.pauses.length > 0 && <span className="print print-tiny">쉼 {s.pauses.length}번</span>}
                <button type="button" className="link-btn" onClick={() => confirm(`${subj?.name ?? ''} 기록을 지울까요?`) && deleteSession(s.id)}>지우기</button>
              </div>
            </li>
          );
        })}
        {list.length === 0 && <li className="sheet-note">아직 기록이 없어요. 아래 타이머로 시작해 보세요.</li>}
      </ul>
      <button type="button" className="link-btn" onClick={addManual}>+ 타이머를 깜빡했을 때: 직접 추가</button>
    </Sheet>
  );
}
