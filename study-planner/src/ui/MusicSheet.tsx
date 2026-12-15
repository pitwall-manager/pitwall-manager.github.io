import { useEffect, useState } from 'react';
import { TRACKS } from '../assets/music';
import { checkSaved, next, play, position, saveAll, seek, setVolume, toggle, useMusic } from '../data/music';
import { setPrefs, usePrefs } from '../data/prefs';
import { HighlightSwatch } from './Highlight';
import { Sheet } from './Sheet';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** 공부 음악: 저작권 걱정 없는 퍼블릭 도메인 / CC0 클래식 녹음 */
export function MusicSheet({ onClose }: { onClose: () => void }) {
  const m = useMusic();
  const prefs = usePrefs();
  const [pos, setPos] = useState(position());
  const [saving, setSaving] = useState<string | null>(null);
  useEffect(() => {
    checkSaved();
    const id = setInterval(() => setPos(position()), 500);
    return () => clearInterval(id);
  }, []);
  const cur = TRACKS.find((t) => t.id === m.trackId) ?? TRACKS[0];
  const allSaved = TRACKS.every((t) => m.saved.has(t.id));

  return (
    <Sheet title="공부 음악" onClose={onClose}>
      <div className="music-now">
        <div className="music-title">
          <span className="hand music-title-name">{cur.title}</span>
          <span className="print print-tiny">{cur.composer} · {cur.performer}</span>
        </div>
        <input className="music-seek" type="range" min={0} max={Math.max(1, Math.floor(pos.d))} step={1} value={Math.floor(pos.t)}
          onChange={(e) => seek(Number(e.target.value))} aria-label="재생 위치" />
        <div className="music-times print print-tiny"><span>{mmss(pos.t)}</span><span>{mmss(pos.d)}</span></div>
        <div className="music-ctrl">
          <button type="button" className="music-btn" onClick={() => next(-1)} aria-label="이전 곡">⏮</button>
          <button type="button" className="music-btn music-btn--main" onClick={toggle} aria-label={m.playing ? '일시정지' : '재생'}>
            {m.loading ? '…' : m.playing ? '❚❚' : '▶'}
          </button>
          <button type="button" className="music-btn" onClick={() => next(1)} aria-label="다음 곡">⏭</button>
        </div>
        <label className="music-vol print print-tiny">
          소리
          <input type="range" min={0} max={1} step={0.05} value={prefs.musicVolume} onChange={(e) => setVolume(Number(e.target.value))} aria-label="음량" />
        </label>
        {m.error && <p className="sheet-note"><b>{m.error}</b></p>}
      </div>

      <ol className="music-list">
        {TRACKS.map((t, i) => (
          <li key={t.id}>
            <button type="button" className={`music-row ${t.id === m.trackId ? 'is-on' : ''}`} onClick={() => play(t.id)}>
              <span className="print print-tiny music-no">{i + 1}</span>
              <span className="music-row-text">
                {t.id === m.trackId && <HighlightSwatch className="music-hl" color="yellow" width={150} height={13} seedKey={`mu-${t.id}`} />}
                <span className="hand music-row-title">{t.title}</span>
                <span className="print print-tiny">{t.composer}</span>
              </span>
              <span className="print print-tiny music-dur">{m.saved.has(t.id) ? '✓ ' : ''}{mmss(t.seconds)}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="font-opts" style={{ marginTop: 10 }}>
        <button type="button" className={`font-opt ${prefs.musicWithTimer ? 'is-on' : ''}`} onClick={() => setPrefs({ musicWithTimer: !prefs.musicWithTimer })}>
          <span>타이머랑 같이 재생</span>
          <span className="print print-tiny">{prefs.musicWithTimer ? '켬 · 시작하면 재생, 멈추면 정지' : '끔'}</span>
        </button>
        <button type="button" className={`font-opt ${allSaved ? 'is-on' : ''}`} disabled={!!saving || allSaved}
          onClick={() => { setSaving('0'); saveAll((d, n) => setSaving(`${d}/${n}`)).finally(() => setSaving(null)); }}>
          <span>오프라인용으로 모두 저장</span>
          <span className="print print-tiny">{allSaved ? '저장됨 ✓' : saving ? `받는 중 ${saving}` : '한 번 들은 곡은 자동 저장'}</span>
        </button>
      </div>

      <p className="sheet-note">
        모든 곡은 저작권이 없는 퍼블릭 도메인/CC0 녹음이에요 (출처: Wikimedia Commons, 처음 들을 때 인터넷 필요).
        {[...new Set(TRACKS.map((t) => t.performer))].map((p) => <span key={p}><br />연주: {p}</span>)}
      </p>
    </Sheet>
  );
}
