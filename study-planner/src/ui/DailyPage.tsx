import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { dayTotalMinutes, splitHM } from '../core/aggregate';
import { type DateKey, ddayLabel, dayEnd, dayStart, parseKey, todayKey, weekdayKo } from '../core/day';
import { hash32 } from '../core/jitter';
import { db } from '../data/db';
import { MEMO_LINES, TASK_LINES, nextDday, updateDay, updateMemoLine, updateTask } from '../data/repo';
import { CheckBox } from './CheckBox';
import { HandInput } from './HandInput';
import { HandText } from './HandText';
import { SubjectCell } from './SubjectCell';
import { Timetable } from './Timetable';
import { useNow } from './useNow';
import { timetableSegments } from '../core/timetable';
import { SESSION_ENDED } from '../data/timer';

export function DailyPage({
  date, onOpenDday, onOpenSessions,
}: { date: DateKey; onOpenDday: () => void; onOpenSessions: (date: DateKey) => void }) {
  const { m, d } = parseKey(date);
  const allSubjects = useLiveQuery(() => db.subjects.orderBy('order').toArray(), []) ?? [];
  const subjects = allSubjects.filter((s) => !s.archived);
  const tasks = useLiveQuery(() => db.tasks.where('date').equals(date).toArray(), [date]) ?? [];
  const day = useLiveQuery(() => db.days.get(date), [date]);
  const today = todayKey();
  const dday = useLiveQuery(() => nextDday(today), [today]);
  // 그날에 걸친 세션만 가져와서 자동 집계 (4시 경계에서 나뉨)
  const sessions = useLiveQuery(
    () => db.sessions.where('start').below(dayEnd(date)).filter((s) => s.end === null || s.end > dayStart(date)).toArray(),
    [date],
  ) ?? [];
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
  useEffect(() => {
    const on = () => setFlash(Date.now());
    window.addEventListener(SESSION_ENDED, on);
    return () => window.removeEventListener(SESSION_ENDED, on);
  }, []);

  const bySlot = new Map(tasks.map((t) => [t.slot, t]));
  const subjectById = new Map(allSubjects.map((s) => [s.id, s]));
  const dateSeed = hash32(date);

  return (
    <div className="daily">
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
          <HandInput
            className="hand"
            seedKey={`goal-${date}`}
            value={day?.goal ?? ''}
            onSave={(v) => updateDay(date, { goal: v })}
            ariaLabel="오늘의 목표"
          />
        </div>
        <div className="d-cell d-total" title="타이머 기록에서 자동 계산 · 눌러서 기록 보기" onClick={() => onOpenSessions(date)}>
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
              return (
                <div className={`d-task ${t?.done ? 'is-done' : ''}`} key={slot}>
                  <SubjectCell
                    seedKey={`sub-${key}-${t?.subjectId ?? ''}`}
                    subject={t?.subjectId ? subjectById.get(t.subjectId) : undefined}
                    subjects={subjects}
                    onPick={(id) => updateTask(date, slot, { subjectId: id })}
                  />
                  <HandInput
                    className="hand d-task-text"
                    seedKey={`task-${key}`}
                    value={t?.text ?? ''}
                    onSave={(v) => updateTask(date, slot, { text: v })}
                    ariaLabel={`할 일 ${slot + 1}`}
                  />
                  <div className="d-task-check">
                    <CheckBox seedKey={key} checked={!!t?.done} onToggle={() => updateTask(date, slot, { done: !t?.done })} />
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
                <HandInput
                  className="hand"
                  seedKey={`memo-${date}-${line}`}
                  value={day?.memo?.[line] ?? ''}
                  onSave={(v) => updateMemoLine(date, line, v)}
                  ariaLabel={`메모 ${line + 1}`}
                />
              </div>
            ))}
          </div>
        </div>
        <Timetable
          segments={segments}
          colorOf={(id) => subjectById.get(id)?.color ?? 'yellow'}
          flash={flash}
          onTap={() => onOpenSessions(date)}
        />
      </div>
    </div>
  );
}
