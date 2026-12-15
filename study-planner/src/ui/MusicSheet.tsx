import { useEffect, useState } from 'react';
import { ALBUMS, performerOf, type Album } from '../assets/music';
import { allTracks, checkSaved, loadCatalog, next, play, position, saveAll, seek, setVolume, toggle, useMusic } from '../data/music';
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
    loadCatalog();
    const id = setInterval(() => setPos(position()), 500);
    return () => clearInterval(id);
  }, []);
  const tracks = allTracks(m.extra);
  const cur = tracks.find((t) => t.id === m.trackId) ?? tracks[0];

  return (
    <Sheet title="공부 음악" onClose={onClose}>
      <div className="music-now">
        <div className="music-title">
          <span className="hand music-title-name">{cur.title}</span>
          <span className="print print-tiny">{ALBUMS[cur.album].title} · {performerOf(cur)}</span>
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

      {(Object.keys(ALBUMS) as Album[]).map((alb) => {
        const list = tracks.filter((t) => t.album === alb);
        const found = alb === 'chopin' || alb === 'debussy';
        if (!list.length && !found) return null;
        if (!list.length) {
          return (
            <section key={alb} className="music-album">
              <h3 className="sheet-h3 music-album-h"><span>{ALBUMS[alb].title}</span></h3>
              <p className="sheet-note music-empty">
                {m.catalog === 'loading' ? 'Wikimedia Commons에서 저작권 없는 녹음을 찾는 중…'
                  : m.catalog === 'error' ? '목록을 불러오지 못했어요. '
                  : '인터넷에 연결되면 저작권 없는 녹음을 찾아와요. '}
                {m.catalog !== 'loading' && <button type="button" className="link-btn" onClick={() => loadCatalog(true)}>다시 찾기</button>}
              </p>
            </section>
          );
        }
        const albSaved = list.every((t) => m.saved.has(t.id));
        return (
          <section key={alb} className="music-album">
            <h3 className="sheet-h3 music-album-h">
              <span>{ALBUMS[alb].title} <span className="music-count">{list.length}곡</span></span>
              <button type="button" className="link-btn" disabled={!!saving || albSaved}
                onClick={() => { setSaving('0'); saveAll((d, n) => setSaving(`${d}/${n}`), alb).finally(() => setSaving(null)); }}>
                {albSaved ? '저장됨 ✓' : saving ? `받는 중 ${saving}` : '오프라인 저장'}
              </button>
            </h3>
            <ol className="music-list">
              {list.map((t, i) => {
                const sec = m.durations[t.id] || t.seconds;
                return (
                  <li key={t.id}>
                    <button type="button" className={`music-row ${t.id === m.trackId ? 'is-on' : ''}`} onClick={() => play(t.id)}>
                      <span className="print print-tiny music-no">{i + 1}</span>
                      <span className="music-row-text">
                        {t.id === m.trackId && <HighlightSwatch className="music-hl" color="yellow" width={150} height={13} seedKey={`mu-${t.id}`} />}
                        <span className="hand music-row-title">{t.title}</span>
                        {found && <span className="print print-tiny">{performerOf(t)} · {t.license === 'CC0' ? 'CC0' : '퍼블릭 도메인'}</span>}
                      </span>
                      <span className="print print-tiny music-dur">{m.saved.has(t.id) ? '✓ ' : ''}{sec ? mmss(sec) : ''}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}

      <div className="font-opts" style={{ marginTop: 10 }}>
        <button type="button" className={`font-opt ${prefs.musicWithTimer ? 'is-on' : ''}`} onClick={() => setPrefs({ musicWithTimer: !prefs.musicWithTimer })}>
          <span>타이머랑 같이 재생</span>
          <span className="print print-tiny">{prefs.musicWithTimer ? '켬 · 시작하면 재생, 멈추면 정지' : '끔'}</span>
        </button>
        <button type="button" className={`font-opt ${prefs.musicShuffle ? 'is-on' : ''}`} onClick={() => setPrefs({ musicShuffle: !prefs.musicShuffle })}>
          <span>섞어 듣기</span>
          <span className="print print-tiny">{prefs.musicShuffle ? '켬' : '끔 · 순서대로'}</span>
        </button>
      </div>

      <p className="sheet-note">
        모든 곡은 저작권이 없는 퍼블릭 도메인/CC0 녹음이에요 (출처: Wikimedia Commons, 처음 들을 때 인터넷 필요).
        <br />바흐 연주: Kimiko Ishizaka (Open Goldberg Variations · Open Well-Tempered Clavier, CC0)
        <br />쇼팽·드뷔시: Commons에서 '퍼블릭 도메인' 또는 'CC0'로 표시된 녹음만 골라 와요 (일주일마다 새로 확인).
        <br />오프라인 저장은 곡당 약 1MB/분이라 와이파이에서 받는 걸 추천해요.
      </p>
    </Sheet>
  );
}
