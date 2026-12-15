import { useSyncExternalStore } from 'react';
import { ALBUMS, TRACKS, trackUrl, type Track } from '../assets/music';
import { getPrefs, setPrefs } from './prefs';

/**
 * 음악 플레이어 (앱 전체에 하나).
 * 곡 파일을 통째로 받아(fetch) 재생 → 서비스 워커가 그대로 저장해서 한 번 들은 곡은 오프라인에서도 재생.
 */
export interface MusicState {
  trackId: string;
  playing: boolean;
  loading: boolean;
  error: string | null;
  saved: Set<string>; // 오프라인 저장된 곡
  durations: Record<string, number>; // 재생해 보고 알게 된 실제 길이
}

const DUR_KEY = 'planner.music.dur';
const loadDur = (): Record<string, number> => {
  try { return JSON.parse(localStorage.getItem(DUR_KEY) ?? '{}'); } catch { return {}; }
};

const first = () => (TRACKS.find((t) => t.id === getPrefs().musicTrack) ?? TRACKS[0]).id;
let state: MusicState = { trackId: first(), playing: false, loading: false, error: null, saved: new Set(), durations: loadDur() };
const listeners = new Set<() => void>();
const set = (patch: Partial<MusicState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

let audio: HTMLAudioElement | null = null;
const blobs = new Map<string, string>();
let loadToken = 0;
let failStreak = 0;

const trackOf = (id: string): Track => TRACKS.find((t) => t.id === id) ?? TRACKS[0];
let canOgg: boolean | null = null;
const srcOf = (t: Track) => {
  if (canOgg === null) canOgg = new Audio().canPlayType('audio/ogg; codecs="vorbis"') !== '';
  return trackUrl(t, document.baseURI, canOgg);
};

function el(): HTMLAudioElement {
  if (audio) return audio;
  audio = new Audio();
  audio.preload = 'auto';
  audio.volume = getPrefs().musicVolume;
  audio.addEventListener('ended', () => next(1, true));
  audio.addEventListener('loadedmetadata', () => {
    const d = Math.round(audio!.duration);
    if (!d || !isFinite(d) || state.durations[state.trackId] === d) return;
    const durations = { ...state.durations, [state.trackId]: d };
    localStorage.setItem(DUR_KEY, JSON.stringify(durations));
    set({ durations });
  });
  audio.addEventListener('pause', () => state.playing && set({ playing: false }));
  audio.addEventListener('play', () => !state.playing && set({ playing: true }));
  setupMediaSession();
  return audio;
}

async function blobUrl(t: Track): Promise<string> {
  const hit = blobs.get(t.id);
  if (hit) return hit;
  const res = await fetch(srcOf(t), { mode: 'cors' });
  if (!res.ok) throw new Error(String(res.status));
  const url = URL.createObjectURL(await res.blob());
  blobs.set(t.id, url);
  state.saved.add(t.id);
  // 메모리는 최근 3곡만
  if (blobs.size > 3) {
    const [old] = blobs.keys();
    if (old !== t.id) {
      URL.revokeObjectURL(blobs.get(old)!);
      blobs.delete(old);
    }
  }
  return url;
}

export async function play(id: string = state.trackId): Promise<void> {
  const a = el();
  const t = trackOf(id);
  const token = ++loadToken;
  if (id !== state.trackId || !a.src) {
    set({ trackId: id, loading: true, error: null });
    setPrefs({ musicTrack: id });
    try {
      const url = await blobUrl(t);
      if (token !== loadToken) return;
      a.src = url;
      failStreak = 0;
    } catch {
      if (token !== loadToken) return;
      set({ loading: false, playing: false, error: navigator.onLine ? `'${t.title}'을(를) 불러오지 못해 다음 곡으로 넘어가요` : '처음 듣는 곡은 인터넷이 필요해요' });
      if (navigator.onLine && ++failStreak < TRACKS.length) next(1, true);
      return;
    }
  }
  updateMediaSession(t);
  try {
    await a.play();
    set({ playing: true, loading: false, error: null });
  } catch {
    set({ playing: false, loading: false });
  }
}

export function pause() {
  audio?.pause();
  set({ playing: false });
}

export const toggle = () => (state.playing ? pause() : play());

export function next(dir: 1 | -1 = 1, auto = false) {
  const i = TRACKS.findIndex((t) => t.id === state.trackId);
  let n = TRACKS[(i + dir + TRACKS.length) % TRACKS.length];
  if (getPrefs().musicShuffle && TRACKS.length > 1) {
    do n = TRACKS[Math.floor(Math.random() * TRACKS.length)]; while (n.id === state.trackId);
  }
  if (audio) audio.currentTime = 0;
  if (state.playing || auto) play(n.id);
  else {
    set({ trackId: n.id });
    setPrefs({ musicTrack: n.id });
    if (audio) audio.removeAttribute('src');
  }
}

export function setVolume(v: number) {
  setPrefs({ musicVolume: v });
  if (audio) audio.volume = v;
}

/** 곡 전체를 미리 받아 두기 (오프라인용) */
export async function saveAll(onProgress?: (done: number, total: number) => void, album?: Track['album']) {
  let done = 0;
  const list = TRACKS.filter((t) => !album || t.album === album);
  for (const t of list) {
    try {
      if (state.saved.has(t.id)) { onProgress?.(++done, list.length); continue; }
      const res = await fetch(srcOf(t), { mode: 'cors' });
      if (res.ok) {
        await res.arrayBuffer();
        state.saved.add(t.id);
      }
    } catch { /* 오프라인 등 */ }
    onProgress?.(++done, list.length);
    set({ saved: new Set(state.saved) });
  }
}

/** 서비스 워커 저장소에 이미 있는 곡 확인 */
export async function checkSaved() {
  if (!('caches' in window)) return;
  const saved = new Set(state.saved);
  for (const t of TRACKS) if (await caches.match(srcOf(t), { ignoreSearch: true, ignoreVary: true })) saved.add(t.id);
  set({ saved });
}

function setupMediaSession() {
  const ms = navigator.mediaSession;
  if (!ms) return;
  ms.setActionHandler('play', () => play());
  ms.setActionHandler('pause', () => pause());
  ms.setActionHandler('nexttrack', () => next(1));
  ms.setActionHandler('previoustrack', () => next(-1));
}

function updateMediaSession(t: Track) {
  if (!navigator.mediaSession || typeof MediaMetadata === 'undefined') return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: t.title,
    artist: `${ALBUMS[t.album].composer} · ${ALBUMS[t.album].performer}`,
    album: ALBUMS[t.album].title,
    artwork: [{ src: new URL('icons/icon-512.png', document.baseURI).href, sizes: '512x512', type: 'image/png' }],
  });
}

export function useMusic(): MusicState {
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => state);
}

/** 재생 위치 (초) — 화면에서 진행 막대용 */
export const position = () => ({ t: audio?.currentTime ?? 0, d: audio?.duration || state.durations[state.trackId] || trackOf(state.trackId).seconds });
export function seek(sec: number) {
  if (audio && audio.src) audio.currentTime = sec;
}
