import { HIGHLIGHTERS } from '../assets/registry';
import { type DateKey, ddayLabel, parseKey, todayKey, WEEKDAYS_KO } from '../core/day';
import { highlighterStrokePath, strokeSeed } from '../core/highlighter';
import { hash32 } from '../core/jitter';
import { daysInMonth, monthGrid } from '../core/periods';
import { fmtHM, heatLevel, minutesByDay, minutesBySubject, sumValues } from '../core/stats';
import { addDays } from '../core/day';
import { removeEvent, updateGoal, updateReview } from '../data/repo';
import { monthStore, useSubjects } from '../data/stores';
import { HandInput } from './HandInput';
import { HandText } from './HandText';
import { useNow } from './useNow';

interface Props {
  first: DateKey;
  half: 0 | 1;
  interactive: boolean;
  onOpenDay?: (d: DateKey) => void;
  onAddEvent?: (date?: DateKey) => void;
}

const KIND_LABEL = { exam: '시험', assessment: '수행', schedule: '일정' } as const;

export const monthKey = (first: DateKey) => {
  const g = monthGrid(first);
  return `${first}|${g[0]}|${g[g.length - 1]}`;
};

export function MonthPage({ first, half, interactive, onOpenDay, onAddEvent }: Props) {
  const data = monthStore.use(monthKey(first));
  const subjects = useSubjects();
  const now = useNow(60_000);
  const { y, m } = parseKey(first);
  if (!data) return <div className="month" />;

  const grid = monthGrid(first);
  const mins = minutesByDay(data.sessions, grid, now);
  const last = addDays(first, daysInMonth(first) - 1);
  const bySubject = minutesBySubject(data.sessions, first, last, now);
  const total = sumValues(bySubject);
  const today = todayKey();
  const rows = grid.length / 7;
  const eventsBy = (d: DateKey) => data.events.filter((e) => e.date === d);
  const review = data.review;
  const goalLines = (data.goal?.text ?? '').split('\n');

  return (
    <div className={`month ${interactive ? '' : 'is-copy'}`}>
      {half === 0 ? (
        <>
          <header className="m-head">
            <span className="hand m-title"><HandText text={`${m}월`} seed={hash32(first)} /></span>
            <span className="print print-tiny">{y} · MONTHLY</span>
          </header>
          <div className="m-wd">
            {WEEKDAYS_KO.map((w, i) => <span key={w} className={`print print-tiny ${i >= 5 ? 'is-weekend' : ''}`}>{w}</span>)}
          </div>
          <div className="m-grid" style={{ gridTemplateRows: `repeat(${rows}, 1fr)` }}>
            {grid.map((d) => {
              const { m: dm, d: dd } = parseKey(d);
              const inMonth = dm === m;
              const v = mins.get(d) ?? 0;
              const lv = heatLevel(v);
              const ev = inMonth ? eventsBy(d) : [];
              return (
                <button key={d} type="button" className={`m-cell ${inMonth ? '' : 'is-out'} ${d === today ? 'is-today' : ''}`} onClick={() => onOpenDay?.(d)}>
                  {lv > 0 && (
                    <svg className="m-heat" viewBox="0 0 68 100" preserveAspectRatio="none" aria-hidden>
                      <path className="tt-stroke" fill="#ffd23f" style={{ opacity: 0.22 + lv * 0.17 }}
                        d={highlighterStrokePath(8, 60, 62 - (12 + lv * 5) / 2, 12 + lv * 5, strokeSeed(`heat-${d}`), 0.3)} />
                    </svg>
                  )}
                  <span className="print m-num">{dd}</span>
                  <span className="m-events">
                    {ev.slice(0, 2).map((e) => (
                      <span key={e.id} className={`m-ev m-ev--${e.kind}`}><HandText text={e.title} seed={hash32(e.id)} /></span>
                    ))}
                  </span>
                  {v > 0 && <span className="hand m-total"><HandText text={fmtHM(v)} seed={hash32(d)} /></span>}
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <section className="m-goal">
            <h4 className="print print-tiny w-h">이번 달 목표</h4>
            {[0, 1].map((line) => (
              <div key={line} className="w-line m-line">
                <HandInput className="hand" seedKey={`mgoal-${first}-${line}`} value={goalLines[line] ?? ''}
                  onSave={(v) => {
                    const next = [goalLines[0] ?? '', goalLines[1] ?? ''];
                    next[line] = v;
                    updateGoal('month', first, { text: next.join('\n').replace(/\n+$/, '') });
                  }} ariaLabel={`이번 달 목표 ${line + 1}`} />
              </div>
            ))}
          </section>

          <section className="m-total-box">
            <span className="print print-tiny">이번 달 총 공부시간</span>
            <span className="m-total-num">
              <span className="hand"><HandText text={String(Math.floor(total / 60))} seed={hash32(first) + 2} /></span>
              <span className="print">h</span>
              <span className="hand"><HandText text={String(total % 60).padStart(2, '0')} seed={hash32(first) + 3} /></span>
              <span className="print">m</span>
            </span>
          </section>

          <section className="m-ratio">
            <h4 className="print print-tiny w-h">과목별 비율</h4>
            <svg width={480} height={22} className="m-ratio-bar">
              <rect x={0.5} y={3.5} width={479} height={15} className="w-track" />
              <g className="tt-hl">
                {(() => {
                  let x = 2;
                  return [...bySubject].sort((a, b) => b[1] - a[1]).map(([sid, v]) => {
                    const s = subjects.find((q) => q.id === sid);
                    const w = total ? (476 * v) / total : 0;
                    const p = <path key={sid} className="tt-stroke" fill={s ? HIGHLIGHTERS[s.color].ink : '#ddd'} d={highlighterStrokePath(x + 2, x + w - 2, 4, 14, strokeSeed(`r-${first}-${sid}`))} />;
                    x += w;
                    return p;
                  });
                })()}
              </g>
            </svg>
            <div className="m-legend">
              {[...bySubject].sort((a, b) => b[1] - a[1]).map(([sid, v]) => {
                const s = subjects.find((q) => q.id === sid);
                return (
                  <span key={sid} className="m-legend-item">
                    <span className="m-dot" style={{ background: s ? HIGHLIGHTERS[s.color].ink : '#ddd' }} />
                    <span className="subject-name"><HandText text={s?.name ?? '?'} seed={hash32(sid)} /></span>
                    <span className="print print-tiny">{Math.round((v / total) * 100)}% · {fmtHM(v)}</span>
                  </span>
                );
              })}
              {total === 0 && <span className="print print-tiny">아직 기록이 없어요</span>}
            </div>
          </section>

          <section className="m-events-box">
            <h4 className="print print-tiny w-h">
              시험 · 수행평가 · 일정
              <button type="button" className="link-btn m-add" onClick={() => onAddEvent?.()}>+ 적기</button>
            </h4>
            <ul className="m-ev-list">
              {data.events.filter((e) => parseKey(e.date).m === m).map((e) => (
                <li key={e.id}>
                  <span className="print print-tiny m-ev-date">{parseKey(e.date).d}일 {KIND_LABEL[e.kind]}</span>
                  <span className={`hand m-ev-title m-ev--${e.kind}`}><HandText text={e.title} seed={hash32(e.id)} /></span>
                  {e.dday && e.date >= today && <span className="hand m-ev-dday"><HandText text={ddayLabel(e.date, today)} seed={hash32(e.id) + 1} /></span>}
                  <button type="button" className="link-btn" onClick={() => removeEvent(e.id)}>×</button>
                </li>
              ))}
            </ul>
          </section>

          <section className="m-review">
            {([['good', '잘한 점'], ['bad', '아쉬운 점'], ['next', '다음 달 목표']] as const).map(([k, label]) => (
              <div key={k} className="m-review-row">
                <span className="print print-tiny m-review-label">{label}</span>
                <div className="w-line">
                  <HandInput className="hand hand-sm" seedKey={`mr-${first}-${k}`} value={review?.[k] ?? ''}
                    onSave={(v) => updateReview('month', first, { [k]: v })} ariaLabel={`월말 회고 ${label}`} />
                </div>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
