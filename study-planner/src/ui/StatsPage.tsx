import { HIGHLIGHTERS } from '../assets/registry';
import { type DateKey, addDays, dayEnd, dayStart, diffDays, hourLabelForRow, parseKey, todayKey, weekStartKey, weekdayIndex } from '../core/day';
import { highlighterStrokePath, strokeSeed } from '../core/highlighter';
import { hash32, mulberry32 } from '../core/jitter';
import { dailyMinutes, fmtHM, groupTotals, heatLevel, hourHistogram, longestSession, maxEntry, minutesBySubject, streaks, sumValues } from '../core/stats';
import { updateGoal } from '../data/repo';
import { useSubjects, yearStore } from '../data/stores';
import { HandInput } from './HandInput';
import { HandText } from './HandText';
import { useNow } from './useNow';

interface Props { first: DateKey; half: 0 | 1; interactive: boolean; onOpenDay?: (d: DateKey) => void }

const W = 480;
const PEN = 'var(--pen)';

/** 손으로 그은 듯한 선: 짧은 마디마다 살짝 흔들림 */
function wobblyPath(pts: [number, number][], seed: number, amp = 0.7): string {
  const rnd = mulberry32(seed);
  const out: string[] = [];
  pts.forEach(([x, y], i) => {
    if (i === 0) return out.push(`M${x.toFixed(1)} ${y.toFixed(1)}`);
    const [px, py] = pts[i - 1];
    const n = Math.max(1, Math.round(Math.hypot(x - px, y - py) / 14));
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const j = k === n ? 0 : (rnd() - 0.5) * 2 * amp;
      out.push(`L${(px + (x - px) * t + j * 0.4).toFixed(1)} ${(py + (y - py) * t + j).toFixed(1)}`);
    }
  });
  return out.join(' ');
}

const hrs = (min: number) => (min >= 600 ? `${Math.round(min / 60)}h` : min >= 60 ? `${(min / 60).toFixed(1)}h` : `${min}m`);
const md = (d: DateKey) => { const { m, d: dd } = parseKey(d); return `${m}/${dd}`; };

export function StatsPage({ first, half, interactive, onOpenDay }: Props) {
  const data = yearStore.use(first);
  const subjects = useSubjects();
  const now = useNow(60_000);
  if (!data) return <div className="stats" />;

  const year = Number(first.slice(0, 4));
  const yearLast = `${year}-12-31`;
  const today = todayKey(now);
  const daily = dailyMinutes(data.sessions, now);
  const inYear = new Map([...daily].filter(([d]) => d.slice(0, 4) === String(year)));
  const total = sumValues(inYear);
  const studied = [...inYear.values()].filter((v) => v > 0).length;
  const st = streaks(inYear, today);
  const months = groupTotals(inYear, 'month');
  const monthVals = Array.from({ length: 12 }, (_, i) => months.get(`${year}-${String(i + 1).padStart(2, '0')}`) ?? 0);
  const curM = parseKey(today).y === year ? parseKey(today).m - 1 : 11;
  const diff = curM > 0 ? monthVals[curM] - monthVals[curM - 1] : null;
  const seed = hash32(first);

  if (half === 0) {
    const maxM = Math.max(60, ...monthVals);
    const CH = 150;
    // 1년 잔디 (월요일 시작, 53주)
    const gStart = weekStartKey(first);
    const weeks = Math.ceil((diffDays(gStart, yearLast) + 1) / 7);
    const cell = Math.min(8.4, (W - 22) / weeks - 0.6);
    const goalLines = (data.goal?.text ?? '').split('\n');
    return (
      <div className={`stats ${interactive ? '' : 'is-copy'}`}>
        <header className="m-head">
          <span className="hand m-title"><HandText text={`${year}년`} seed={seed} /></span>
          <span className="print print-tiny">STATS · YEARLY</span>
        </header>
        <div className="s-summary">
          {[
            ['총 공부', hrs(total)],
            ['공부한 날', `${studied}일`],
            ['하루 평균', studied ? fmtHM(Math.round(total / studied)) : '-'],
            ['연속', `${st.current}일`, `최장 ${st.longest}일`],
          ].map(([label, v, sub], i) => (
            <div key={label} className="s-box">
              <span className="print print-tiny">{label}</span>
              <span className="hand s-big"><HandText text={v} seed={seed + i} /></span>
              {sub && <span className="print print-tiny s-sub">{sub}</span>}
            </div>
          ))}
        </div>

        <section className="s-sec">
          <h4 className="print print-tiny w-h">
            월별 추이
            {diff !== null && monthVals[curM - 1] + monthVals[curM] > 0 && (
              <span className="hand s-note"><HandText text={`${curM + 1}월은 지난달보다 ${diff >= 0 ? '+' : '-'}${hrs(Math.abs(diff))}`} seed={seed + 9} /></span>
            )}
          </h4>
          <svg width={W} height={CH + 36} className="s-chart">
            <path d={wobblyPath([[10, CH + 4], [W - 4, CH + 4]], seed)} stroke={PEN} strokeWidth={1.1} fill="none" />
            <g className="tt-hl">
              {monthVals.map((v, i) => {
                const cx = 26 + i * ((W - 36) / 12) + 6;
                const h = (v / maxM) * (CH - 18);
                return v > 0 ? (
                  <g key={i} transform={`translate(${cx - 11} ${CH + 2}) rotate(-90)`}>
                    <path className="tt-stroke" fill={HIGHLIGHTERS[i === curM ? 'coral' : 'yellow'].ink} d={highlighterStrokePath(3, Math.max(4, h), 0, 22, strokeSeed(`m${year}-${i}`), 0.25)} />
                  </g>
                ) : null;
              })}
            </g>
            {monthVals.map((v, i) => {
              const cx = 26 + i * ((W - 36) / 12) + 6;
              const h = (v / maxM) * (CH - 18);
              return (
                <g key={i}>
                  {v > 0 && <text x={cx} y={CH - h - 4} className="s-val" textAnchor="middle">{hrs(v)}</text>}
                  <text x={cx} y={CH + 22} className={`s-axis ${i === curM ? 'is-now' : ''}`} textAnchor="middle">{i + 1}월</text>
                </g>
              );
            })}
          </svg>
        </section>

        <section className="s-sec">
          <h4 className="print print-tiny w-h">1년 잔디 <span className="s-legend">{[1, 2, 3, 4].map((l) => <i key={l} className={`s-heat s-heat--${l}`} />)} 많이</span></h4>
          <svg width={W} height={7 * (cell + 1) + 16} className="s-chart">
            {Array.from({ length: weeks }, (_, w) => {
              const wd = addDays(gStart, w * 7);
              const showMonth = parseKey(addDays(wd, 6)).d <= 7 && addDays(wd, 6).slice(0, 4) === String(year);
              return showMonth ? <text key={`l${w}`} x={22 + w * (cell + 0.6)} y={8} className="s-axis s-axis--sm">{parseKey(addDays(wd, 6)).m}</text> : null;
            })}
            {['월', '수', '금'].map((t, i) => <text key={t} x={0} y={14 + (i * 2 + 1) * (cell + 1) - 1} className="s-axis s-axis--sm">{t}</text>)}
            {Array.from({ length: weeks * 7 }, (_, k) => {
              const d = addDays(gStart, k);
              if (d.slice(0, 4) !== String(year) || d > today) return null;
              const lv = heatLevel(inYear.get(d) ?? 0);
              const w = Math.floor(k / 7);
              return (
                <rect key={d} x={22 + w * (cell + 0.6)} y={12 + weekdayIndex(d) * (cell + 1)} width={cell} height={cell} rx={1.6}
                  className={`s-heat s-heat--${lv} ${onOpenDay ? 'is-link' : ''}`} onClick={onOpenDay && lv ? () => onOpenDay(d) : undefined}>
                  <title>{`${md(d)} ${fmtHM(inYear.get(d) ?? 0)}`}</title>
                </rect>
              );
            })}
          </svg>
        </section>

        <section className="s-sec s-goal">
          <h4 className="print print-tiny w-h">올해 목표 · 다짐</h4>
          {[0, 1, 2, 3].map((line) => (
            <div key={line} className="w-line m-line">
              <HandInput className="hand" seedKey={`ygoal-${year}-${line}`} value={goalLines[line] ?? ''}
                onSave={(v) => {
                  const next = [0, 1, 2, 3].map((i) => goalLines[i] ?? '');
                  next[line] = v;
                  updateGoal('year', first, { text: next.join('\n').replace(/\n+$/, '') });
                }} ariaLabel={`올해 목표 ${line + 1}`} />
            </div>
          ))}
        </section>
      </div>
    );
  }

  // ───── 오른쪽: 최근 12주, 과목 누적, 시간대, 최고 기록
  const endDay = today < yearLast ? (today >= first ? today : yearLast) : yearLast;
  const lastWeek = weekStartKey(endDay);
  const weekKeys = Array.from({ length: 12 }, (_, i) => addDays(lastWeek, (i - 11) * 7));
  const weekTotals = groupTotals(daily, 'week');
  const wv = weekKeys.map((k) => weekTotals.get(k) ?? 0);
  const maxW = Math.max(120, ...wv);
  const LH = 120;
  const pts = wv.map((v, i) => [24 + i * ((W - 40) / 11), 10 + LH - (v / maxW) * LH] as [number, number]);
  const avgW = Math.round(sumValues(new Map(wv.map((v, i) => [i, v]))) / 12);

  const bySub = [...minutesBySubject(data.sessions, first, yearLast, now)].sort((a, b) => b[1] - a[1]).slice(0, 7);
  const maxS = Math.max(1, ...bySub.map((e) => e[1]));
  const hist = hourHistogram(data.sessions, dayStart(first), dayEnd(yearLast), now);
  const order = Array.from({ length: 24 }, (_, r) => hourLabelForRow(r) % 24);
  const maxH = Math.max(1, ...hist);
  const peak = hist.indexOf(Math.max(...hist));

  const bestDay = maxEntry(inYear);
  const bestWeek = maxEntry(new Map([...weekTotals].filter(([k]) => k.slice(0, 4) === String(year) || addDays(k, 6).slice(0, 4) === String(year))));
  const bestMonth = maxEntry(months);
  const yearSessions = data.sessions.filter((s) => s.start >= dayStart(first) && s.start < dayEnd(yearLast));
  const longest = longestSession(yearSessions, now);
  const longSub = longest && subjects.find((s) => s.id === longest.session.subjectId);
  const bests: [string, string, string, DateKey | null][] = [
    ['최고의 날', bestDay ? md(bestDay[0]) : '-', bestDay ? fmtHM(bestDay[1]) : '', bestDay?.[0] ?? null],
    ['최고의 주', bestWeek ? `${md(bestWeek[0])} 주` : '-', bestWeek ? fmtHM(bestWeek[1]) : '', null],
    ['최고의 달', bestMonth ? `${Number(bestMonth[0].slice(5))}월` : '-', bestMonth ? fmtHM(bestMonth[1]) : '', null],
    ['최장 집중', longest ? `${md(todayKey(longest.session.start))}${longSub ? ` ${longSub.name}` : ''}` : '-', longest ? fmtHM(longest.minutes) : '', longest ? todayKey(longest.session.start) : null],
  ];

  return (
    <div className={`stats ${interactive ? '' : 'is-copy'}`}>
      <header className="m-head">
        <span className="print print-tiny">{year} · TRENDS</span>
      </header>
      <section className="s-sec">
        <h4 className="print print-tiny w-h">최근 12주 <span className="s-note-print">주 평균 {hrs(avgW)}</span></h4>
        <svg width={W} height={LH + 34} className="s-chart">
          <path d={wobblyPath([[14, LH + 12], [W - 4, LH + 12]], seed + 1)} stroke={PEN} strokeWidth={1.1} fill="none" />
          <path d={wobblyPath([[14, 10 + LH - (avgW / maxW) * LH], [W - 4, 10 + LH - (avgW / maxW) * LH]], seed + 2, 0.4)} className="s-avg" />
          <g className="tt-hl">
            <path className="tt-stroke" fill="none" stroke={HIGHLIGHTERS.sky.ink} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" d={wobblyPath(pts, seed + 3, 1.2)} />
          </g>
          <path d={wobblyPath(pts, seed + 4, 0.6)} stroke={PEN} strokeWidth={1.4} fill="none" strokeLinejoin="round" />
          {pts.map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r={2.3} fill={PEN} />
              {wv[i] > 0 && (i === 11 || wv[i] === Math.max(...wv)) && <text x={x} y={y - 7} className="s-val" textAnchor="middle">{hrs(wv[i])}</text>}
              {i % 2 === 1 && <text x={x} y={LH + 28} className="s-axis s-axis--sm" textAnchor="middle">{md(weekKeys[i])}</text>}
            </g>
          ))}
        </svg>
      </section>

      <section className="s-sec">
        <h4 className="print print-tiny w-h">과목별 누적</h4>
        {bySub.length === 0 && <p className="print print-tiny s-empty">아직 기록이 없어요. 타이머를 켜면 여기에 쌓여요.</p>}
        <svg width={W} height={bySub.length * 24 + 2} className="s-chart">
          {bySub.map(([sid, v], i) => {
            const s = subjects.find((q) => q.id === sid);
            const w = ((W - 140) * v) / maxS;
            return (
              <g key={sid} transform={`translate(0 ${i * 24})`}>
                <text x={0} y={16} className="s-sub-name">{s?.name ?? '삭제된 과목'}</text>
                <g className="tt-hl"><path className="tt-stroke" fill={s ? HIGHLIGHTERS[s.color].ink : '#ccc'} d={highlighterStrokePath(76, 76 + Math.max(6, w), 4, 15, strokeSeed(`ys-${year}-${sid}`))} /></g>
                <text x={84 + Math.max(6, w)} y={16} className="s-val">{fmtHM(v)} · {Math.round((100 * v) / Math.max(1, total))}%</text>
              </g>
            );
          })}
        </svg>
      </section>

      <section className="s-sec">
        <h4 className="print print-tiny w-h">주로 공부한 시간대 {hist[peak] > 0 && <span className="s-note-print">가장 많이: {peak}시</span>}</h4>
        <svg width={W} height={78} className="s-chart">
          <path d={wobblyPath([[0, 60], [W, 60]], seed + 5)} stroke={PEN} strokeWidth={1} fill="none" />
          <g className="tt-hl">
            {order.map((h, i) => hist[h] > 0 && (
              <g key={h} transform={`translate(${i * 20 + 3} 59) rotate(-90)`}>
                <path className="tt-stroke" fill={HIGHLIGHTERS[h === peak ? 'lavender' : 'mint'].ink} d={highlighterStrokePath(1, Math.max(3, (hist[h] / maxH) * 52), 0, 14, strokeSeed(`h${year}-${h}`), 0.25)} />
              </g>
            ))}
          </g>
          {order.map((h, i) => i % 3 === 0 && <text key={h} x={i * 20 + 10} y={74} className="s-axis s-axis--sm" textAnchor="middle">{h}</text>)}
        </svg>
      </section>

      <section className="s-sec s-best">
        <h4 className="print print-tiny w-h">최고 기록</h4>
        {bests.map(([label, what, v, d], i) => (
          <button key={label} type="button" className="s-best-row" disabled={!d || !onOpenDay} onClick={() => d && onOpenDay?.(d)}>
            <span className="print print-tiny s-best-label">{label}</span>
            <span className="hand s-best-what"><HandText text={what} seed={seed + 20 + i} /></span>
            <span className="hand s-best-v"><HandText text={v} seed={seed + 30 + i} /></span>
          </button>
        ))}
      </section>
    </div>
  );
}
