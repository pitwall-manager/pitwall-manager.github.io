import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HIGHLIGHTERS } from '../assets/registry';
import { type DateKey, addDays, parseKey, todayKey, WEEKDAYS_KO } from '../core/day';
import { highlighterStrokePath, strokeSeed } from '../core/highlighter';
import { hash32 } from '../core/jitter';
import { fmtHM, minutesByDay, minutesBySubject } from '../core/stats';
import { timetableSegments } from '../core/timetable';
import type { Task } from '../data/db';
import { sendTodoToDay, updateGoal, updateReview, updateWeekTodo } from '../data/repo';
import { useSubjects, weekStore, type PeriodData } from '../data/stores';
import { CheckBox } from './CheckBox';
import { HandInput } from './HandInput';
import { HandText } from './HandText';
import { useNow } from './useNow';

interface Props {
  start: DateKey; // 월요일
  half: 0 | 1; // 0 = 왼쪽(월~목), 1 = 오른쪽(금~일 + 목표)
  interactive: boolean;
  onOpenDay?: (d: DateKey) => void;
  onToast?: (m: string) => void;
}

const TODO_LINES = 5;

function DayBlock({ date, tasks, minutes, onOpen }: { date: DateKey; tasks: Task[]; minutes: number; onOpen?: () => void }) {
  const { m, d } = parseKey(date);
  const list = tasks.filter((t) => t.text.trim()).sort((a, b) => a.slot - b.slot);
  const shown = list.slice(0, 4);
  const isToday = date === todayKey();
  return (
    <div className={`w-day ${isToday ? 'is-today' : ''}`} data-drop-date={date}>
      <button type="button" className="w-day-head" onClick={onOpen}>
        <span className="print w-wd">{WEEKDAYS_KO[(new Date(parseKey(date).y, m - 1, d).getDay() + 6) % 7]}</span>
        <span className="print print-tiny">{m}.{d}</span>
        <span className="w-day-total">
          {minutes > 0 && <span className="hand hand-sm"><HandText text={fmtHM(minutes)} seed={hash32(date)} /></span>}
        </span>
      </button>
      {shown.map((t) => (
        <div key={t.id} className={`w-task ${t.done ? 'is-done' : ''}`}>
          <span className={`w-box ${t.done ? 'is-on' : ''}`} />
          <span className="hand w-task-text"><HandText text={t.text} seed={hash32(t.id)} /></span>
        </div>
      ))}
      {list.length > 4 && <span className="print print-tiny w-more">+{list.length - 4}</span>}
    </div>
  );
}

/** 과목별 목표 시간 vs 실제 → 형광펜 게이지 */
function Gauges({ start, data }: { start: DateKey; data: PeriodData }) {
  const subjects = useSubjects();
  const now = useNow(60_000);
  const actual = minutesBySubject(data.sessions, start, addDays(start, 6), now);
  const targets = data.goal?.subjectTargets ?? {};
  const rows = subjects.filter((s) => !s.archived || actual.get(s.id)).slice(0, 6);
  const TRACK = 250;
  return (
    <section className="w-gauges">
      <h4 className="print print-tiny w-h">과목별 목표 / 실제</h4>
      {rows.map((s) => {
        const a = actual.get(s.id) ?? 0;
        const t = targets[s.id] ?? 0;
        const ratio = t ? Math.min(1, a / t) : 0;
        return (
          <div key={s.id} className="w-gauge">
            <span className="subject-name w-gauge-name"><HandText text={s.name} seed={hash32(s.id)} /></span>
            <svg width={TRACK} height={16} className="w-gauge-track">
              <rect x={0.5} y={2.5} width={TRACK - 1} height={11} className="w-track" />
              {Array.from({ length: 9 }, (_, i) => <line key={i} x1={(TRACK / 10) * (i + 1)} x2={(TRACK / 10) * (i + 1)} y1={10} y2={13.5} className="w-tick" />)}
              {ratio > 0 && (
                <path className="tt-stroke" fill={HIGHLIGHTERS[s.color].ink}
                  d={highlighterStrokePath(3, 3 + (TRACK - 6) * ratio, 2, 12, strokeSeed(`g-${start}-${s.id}`))} />
              )}
            </svg>
            <span className="hand hand-sm w-gauge-val"><HandText text={fmtHM(a)} seed={hash32(s.id + start)} /></span>
            <label className="w-target">
              <span className="print print-tiny">/</span>
              <input type="number" min={0} max={99} inputMode="numeric" value={t ? Math.round(t / 6) / 10 : ''} placeholder="-"
                onChange={(e) => updateGoal('week', start, { subjectTargets: { ...targets, [s.id]: Math.round((parseFloat(e.target.value) || 0) * 60) } })} />
              <span className="print print-tiny">h</span>
            </label>
          </div>
        );
      })}
    </section>
  );
}

/** 미니 주간 타임테이블: 7일 × 24시간 → 공부 패턴 */
function MiniTimetable({ start, data }: { start: DateKey; data: PeriodData }) {
  const subjects = useSubjects();
  const now = useNow(60_000);
  const color = new Map(subjects.map((s) => [s.id, HIGHLIGHTERS[s.color].ink]));
  const LW = 18, CW = (480 - LW) / 24, RH = 13, TOP = 12;
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const segs = useMemo(() => days.map((d) => timetableSegments(data.sessions, d, now)), [data.sessions, start, Math.floor(now / 60_000)]);
  return (
    <section className="w-mini">
      <h4 className="print print-tiny w-h">이번 주 공부 패턴</h4>
      <svg width={480} height={TOP + RH * 7 + 2} className="w-mini-svg">
        {Array.from({ length: 24 }, (_, h) => (
          <text key={h} x={LW + h * CW + CW / 2} y={8} className="w-mini-num">{h % 3 === 0 ? ((4 + h) % 12 || 12) : ''}</text>
        ))}
        <g className="tt-hl">
          {segs.map((list, r) => list.map((sg) => (
            <path key={sg.key} className="tt-stroke" fill={color.get(sg.subjectId) ?? '#ffe342'}
              d={highlighterStrokePath(LW + sg.row * CW + (sg.from / 60) * CW, LW + sg.row * CW + (sg.to / 60) * CW, TOP + r * RH + 2.5, RH - 5, strokeSeed(sg.key))} />
          )))}
        </g>
        {days.map((d, r) => (
          <g key={d}>
            <text x={LW / 2} y={TOP + r * RH + RH / 2 + 0.5} className="w-mini-num">{WEEKDAYS_KO[r]}</text>
            <line x1={0} x2={480} y1={TOP + (r + 1) * RH} y2={TOP + (r + 1) * RH} className="tt-line-soft" />
          </g>
        ))}
        {Array.from({ length: 25 }, (_, h) => (
          <line key={h} x1={LW + h * CW} x2={LW + h * CW} y1={TOP} y2={TOP + RH * 7} className={h % 6 === 0 ? 'tt-line' : 'tt-line-soft'} />
        ))}
        <line x1={0} x2={480} y1={TOP} y2={TOP} className="tt-line-strong" />
        <line x1={0} x2={480} y1={TOP + RH * 7} y2={TOP + RH * 7} className="tt-line-strong" />
      </svg>
    </section>
  );
}

export function WeekPage({ start, half, interactive, onOpenDay, onToast }: Props) {
  const data = weekStore.use(start);
  const subjects = useSubjects();
  const now = useNow(60_000);
  const [drag, setDrag] = useState<{ x: number; y: number; text: string } | null>(null);
  const [sendIdx, setSendIdx] = useState<number | null>(null);
  const dragIdx = useRef<number | null>(null);

  if (!data) return <div className="week" />;
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const mins = minutesByDay(data.sessions, days, now);
  const tasksBy = (d: DateKey) => data.tasks.filter((t) => t.date === d);
  const { m, d } = parseKey(start);
  const end = parseKey(addDays(start, 6));
  const weekTotal = [...mins.values()].reduce((a, b) => a + b, 0);
  const todos = data.goal?.todos ?? [];
  const review = data.review;

  const send = async (idx: number, date: DateKey) => {
    const ok = await sendTodoToDay(start, idx, date);
    const { m: mm, d: dd } = parseKey(date);
    onToast?.(ok ? `${mm}/${dd} 일간 페이지로 보냈어요` : '보낼 수 없어요 (빈 줄 없음 또는 빈 할 일)');
  };

  const dragHandlers = (idx: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (!todos[idx]?.text.trim()) return;
      e.preventDefault();
      e.stopPropagation();
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      dragIdx.current = idx;
      setDrag({ x: e.clientX, y: e.clientY, text: todos[idx].text });
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (dragIdx.current === null) return;
      setDrag((g) => (g ? { ...g, x: e.clientX, y: e.clientY } : g));
      document.querySelectorAll('.w-day.is-drop').forEach((el) => el.classList.remove('is-drop'));
      document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop-date]')?.classList.add('is-drop');
    },
    onPointerUp: (e: React.PointerEvent) => {
      const i = dragIdx.current;
      dragIdx.current = null;
      setDrag(null);
      document.querySelectorAll('.w-day.is-drop').forEach((el) => el.classList.remove('is-drop'));
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop-date]') as HTMLElement | null;
      if (i !== null && target?.dataset.dropDate) send(i, target.dataset.dropDate);
      else if (i !== null) setSendIdx(i); // 그냥 누르면 요일 고르기
    },
  });

  return (
    <div className={`week ${interactive ? '' : 'is-copy'}`}>
      {half === 0 ? (
        <>
          <header className="w-head">
            <span className="hand hand-xl"><HandText text={`${m}.${d} – ${end.m}.${end.d}`} seed={hash32(start)} /></span>
            <span className="print print-tiny">WEEKLY</span>
            <span className="w-head-total">
              <span className="print print-tiny">이번 주</span>
              <span className="hand hand-lg"><HandText text={fmtHM(weekTotal)} seed={hash32(start) + 1} /></span>
            </span>
          </header>
          <div className="w-days w-days--4">
            {days.slice(0, 4).map((dd) => <DayBlock key={dd} date={dd} tasks={tasksBy(dd)} minutes={mins.get(dd) ?? 0} onOpen={() => onOpenDay?.(dd)} />)}
          </div>
          <Gauges start={start} data={data} />
          <MiniTimetable start={start} data={data} />
        </>
      ) : (
        <>
          <header className="w-head w-head--goal">
            <span className="print print-tiny d-label">이번 주 목표</span>
            <HandInput className="hand" seedKey={`wgoal-${start}`} value={data.goal?.text ?? ''} onSave={(v) => updateGoal('week', start, { text: v })} ariaLabel="이번 주 목표" />
          </header>
          <div className="w-days w-days--3">
            {days.slice(4).map((dd) => <DayBlock key={dd} date={dd} tasks={tasksBy(dd)} minutes={mins.get(dd) ?? 0} onOpen={() => onOpenDay?.(dd)} />)}
          </div>
          <section className="w-todos">
            <h4 className="print print-tiny w-h">이번 주 할 일 <span className="w-hint">⠿ 끌어서 요일로 · 눌러서 보내기</span></h4>
            {Array.from({ length: TODO_LINES }, (_, i) => {
              const t = todos[i];
              const sentDay = t?.sentTo ? WEEKDAYS_KO[(new Date(parseKey(t.sentTo).y, parseKey(t.sentTo).m - 1, parseKey(t.sentTo).d).getDay() + 6) % 7] : null;
              return (
                <div key={i} className={`w-todo ${t?.done ? 'is-done' : ''}`}>
                  <span className="w-grip" {...dragHandlers(i)} aria-label="끌어서 요일로 보내기">⠿</span>
                  <HandInput className="hand" seedKey={`wtodo-${start}-${i}`} value={t?.text ?? ''} onSave={(v) => updateWeekTodo(start, i, { text: v })} ariaLabel={`주간 할 일 ${i + 1}`} />
                  {sentDay && <span className="print print-tiny w-sent">→{sentDay}</span>}
                  <CheckBox seedKey={`wt-${start}-${i}`} checked={!!t?.done} onToggle={() => updateWeekTodo(start, i, { done: !t?.done })} />
                  {sendIdx === i && (
                    <div className="w-send paper-card">
                      {days.map((dd, k) => (
                        <button key={dd} type="button" onClick={() => { setSendIdx(null); send(i, dd); }}>{WEEKDAYS_KO[k]}</button>
                      ))}
                      <button type="button" onClick={() => setSendIdx(null)}>×</button>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
          <section className="w-review">
            {([['good', '잘한 점'], ['bad', '아쉬운 점'], ['next', '다음 주 목표']] as const).map(([k, label]) => (
              <div key={k} className="w-review-col">
                <h4 className="print print-tiny w-h">{label}</h4>
                {[0, 1, 2, 3].map((line) => {
                  const lines = (review?.[k] ?? '').split('\n');
                  return (
                    <div key={line} className="w-line">
                      <HandInput className="hand hand-sm" seedKey={`wr-${start}-${k}-${line}`} value={lines[line] ?? ''}
                        onSave={(v) => {
                          const next = [...lines];
                          while (next.length < 4) next.push('');
                          next[line] = v;
                          updateReview('week', start, { [k]: next.join('\n').replace(/\n+$/, '') });
                        }} ariaLabel={`${label} ${line + 1}`} />
                    </div>
                  );
                })}
              </div>
            ))}
          </section>
        </>
      )}
      {drag && createPortal(
        <div className="drag-ghost paper-card" style={{ left: drag.x, top: drag.y }}>
          <span className="hand"><HandText text={drag.text} seed={7} /></span>
        </div>,
        document.body,
      )}
      {subjects.length === 0 && null}
    </div>
  );
}
