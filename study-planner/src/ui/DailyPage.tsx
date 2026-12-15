import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { dayTotalMinutes, splitHM } from '../core/aggregate';
import { type DateKey, addDays, ddayLabel, parseKey, todayKey, weekdayKo, diffDays } from '../core/day';
import { hash32 } from '../core/jitter';
import { timetableSegments } from '../core/timetable';
import { CARRIED, carryOver, isPageEmpty, unfinishedLines, type CarriedDetail } from '../data/carry';
import { MEMO_LINES, TASK_LINES, updateDay, updateMemoLine, updateTask } from '../data/repo';
import { dayStore, ddayStore, useSubjects } from '../data/stores';
import { SESSION_ENDED } from '../data/timer';
import { CheckBox } from './CheckBox';
import { HandInput } from './HandInput';
import { HandText } from './HandText';
import { InkSurface } from './InkSurface';
import { SubjectCell } from './SubjectCell';
import { Timetable } from './Timetable';
import { useNow } from './useNow';

export interface DailyPageProps {
  date: DateKey;
  /** false = 넘김 애니메이션용 사본 (입력 안 됨) */
  interactive?: boolean;
  onOpenDday?: () => void;
  onOpenSessions?: (date: DateKey) => void;
}

/** 어제 못 끝낸 할 일 옮겨쓰기 제안 */
function CarryCard({ date }: { date: DateKey }) {
  const today = todayKey();
  const offset = diffDays(today, date);
  const info = useLiveQuery(async () => {
    if (offset < 0 || offset > 1) return null;
    const [lines, empty] = await Promise.all([unfinishedLines(addDays(date, -1)), isPageEmpty(date)]);
    return empty && lines.length ? lines.length : null;
  }, [date, offset]);
  if (!info) return null;
  return (
    <div className="carry-card paper-card no-ink" role="dialog">
      <div className="carry-tape" />
      <p className="carry-text">어제 못 끝낸 할 일 <b>{info}개</b>, 옮겨쓸까요?</p>
      <div className="carry-actions">
        <button type="button" className="timer-btn timer-btn--start" onClick={() => carryOver(date)}>옮겨쓰기</button>
        <button type="button" className="timer-btn" onClick={() => updateDay(date, { carry: 'dismissed' })}>괜찮아요</button>
      </div>
    </div>
  );
}

export function DailyPage({ date, interactive = true, onOpenDday, onOpenSessions }: DailyPageProps) {
  const { m, d } = parseKey(date);
  const allSubjects = useSubjects();
  const subjects = allSubjects.filter((s) => !s.archived);
  const data = dayStore.use(date);
  const tasks = data?.tasks ?? [];
  const day = data?.day;
  const sessions = data?.sessions ?? [];
  const strokes = data?.strokes ?? [];
  const today = todayKey();
  const dday = ddayStore.use(today);

  const hasActive = sessions.some((s) => s.end === null);
  const now = useNow(hasActive ? 5_000 : 60_000);
  const { h, m: min } = splitHM(dayTotalMinutes(sessions, date, now));
  const nowMinute = Math.floor(now / 60_000) * 60_000; // 획은 1분 단위로만 바뀜
  const segments = useMemo(
    () => timetableSegments(sessions, date, hasActive ? nowMinute : now),
    [sessions, date, hasActive ? nowMinute : 0],
  );

  // 공부 끝나면 오늘 칠한 타임테이블이 한 번 반짝
  const [flash, setFlash] = useState(0);
  // 옮겨쓰기 애니메이션: 써지는 줄 / 획
  const [writing, setWriting] = useState<{ slots: Map<number, number>; strokes: Map<string, number> }>({ slots: new Map(), strokes: new Map() });
  useEffect(() => {
    if (!interactive) return;
    const onEnd = () => setFlash(Date.now());
    const onCarry = (e: Event) => {
      const det = (e as CustomEvent<CarriedDetail>).detail;
      if (det.date !== date) return;
      setWriting({
        slots: new Map(det.slots.map((s, i) => [s, i])),
        strokes: new Map(det.strokeIds.map((id, i) => [id, i])),
      });
      setTimeout(() => setWriting({ slots: new Map(), strokes: new Map() }), 1200 + det.slots.length * 260 + det.strokeIds.length * 90);
    };
    window.addEventListener(SESSION_ENDED, onEnd);
    window.addEventListener(CARRIED, onCarry);
    return () => {
      window.removeEventListener(SESSION_ENDED, onEnd);
      window.removeEventListener(CARRIED, onCarry);
    };
  }, [date, interactive]);

  const bySlot = new Map(tasks.map((t) => [t.slot, t]));
  const subjectById = new Map(allSubjects.map((s) => [s.id, s]));
  const dateSeed = hash32(date);
  const showCarry = interactive && data !== undefined && !day?.carry;

  return (
    <InkSurface date={date} strokes={strokes} interactive={interactive} writing={writing.strokes}>
      <div className={`daily ${interactive ? '' : 'is-copy'}`}>
        <header className="d-head">
          <div className="d-cell d-date">
            <span className="hand hand-lg"><HandText text={String(m)} seed={dateSeed} /></span>
            <span className="print">월</span>
            <span className="hand hand-lg"><HandText text={String(d)} seed={dateSeed + 1} /></span>
            <span className="print">일</span>
            <span className="hand hand-lg"><HandText text={weekdayKo(date)} seed={dateSeed + 2} /></span>
            <span className="print">요일</span>
          </div>
          <button type="button" className="d-cell d-dday" onClick={onOpenDday} aria-label="D-day 설정">
            <span className="print print-tiny d-label">D-day</span>
            {dday && (
              <>
                <span className="hand hand-xl"><HandText text={ddayLabel(dday.date, date)} seed={hash32(dday.id)} /></span>
                <span className="hand hand-sm d-dday-title"><HandText text={dday.title} seed={hash32(dday.id) + 7} /></span>
              </>
            )}
          </button>
          <div className="d-cell d-goal">
            <span className="print print-tiny d-label">오늘의 목표</span>
            <HandInput className="hand" seedKey={`goal-${date}`} value={day?.goal ?? ''}
              onSave={(v) => updateDay(date, { goal: v })} ariaLabel="오늘의 목표" />
          </div>
          <div className="d-cell d-total" title="타이머 기록에서 자동 계산 · 눌러서 기록 보기" onClick={() => onOpenSessions?.(date)}>
            <span className="hand hand-lg d-num"><HandText text={String(h)} seed={dateSeed + 3} /></span>
            <span className="print">h</span>
            <span className="hand hand-lg d-num"><HandText text={String(min).padStart(2, '0')} seed={dateSeed + 4} /></span>
            <span className="print">m</span>
          </div>
        </header>

        <div className="d-body">
          <div className="d-left">
            <div className="d-tasks">
              {Array.from({ length: TASK_LINES }, (_, slot) => {
                const t = bySlot.get(slot);
                const key = `${date}#${slot}`;
                const w = writing.slots.get(slot);
                return (
                  <div
                    className={`d-task ${t?.done ? 'is-done' : ''} ${t?.movedTo ? 'is-moved' : ''} ${w !== undefined ? 'is-writing' : ''}`}
                    style={w !== undefined ? { ['--w' as string]: w } : undefined}
                    key={slot}
                  >
                    <SubjectCell
                      seedKey={`sub-${key}-${t?.subjectId ?? ''}`}
                      subject={t?.subjectId ? subjectById.get(t.subjectId) : undefined}
                      subjects={subjects}
                      onPick={(id) => updateTask(date, slot, { subjectId: id })}
                    />
                    <HandInput className="hand d-task-text" seedKey={`task-${key}`} value={t?.text ?? ''}
                      onSave={(v) => updateTask(date, slot, { text: v })} ariaLabel={`할 일 ${slot + 1}`} />
                    <div className="d-task-check">
                      <CheckBox seedKey={key} checked={!!t?.done} moved={!!t?.movedTo}
                        onToggle={() => updateTask(date, slot, { done: !t?.done })} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="d-memo-gap">
              <span className="print print-tiny">memo</span>
            </div>
            <div className="d-memo">
              {Array.from({ length: MEMO_LINES }, (_, line) => (
                <div className="d-memo-line" key={line}>
                  <HandInput className="hand" seedKey={`memo-${date}-${line}`} value={day?.memo?.[line] ?? ''}
                    onSave={(v) => updateMemoLine(date, line, v)} ariaLabel={`메모 ${line + 1}`} />
                </div>
              ))}
            </div>
          </div>
          <Timetable
            segments={segments}
            colorOf={(id) => subjectById.get(id)?.color ?? 'yellow'}
            flash={flash}
            onTap={() => onOpenSessions?.(date)}
          />
        </div>
        {showCarry && <CarryCard date={date} />}
      </div>
    </InkSurface>
  );
}
