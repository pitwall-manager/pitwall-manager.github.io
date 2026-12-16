/**
 * 손맛: 넘김 소리 / 펜 긁는 소리 / 진동. 소리 파일 없이 WebAudio 노이즈로 합성 (설정에서 끌 수 있음).
 */
import { getPrefs } from '../data/prefs';

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function audio() {
  if (!getPrefs().sound) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  } catch {
    return null;
  }
}

function burst(at: number, dur: number, f0: number, f1: number, q: number, vol: number, type: BiquadFilterType = 'bandpass') {
  const a = ctx!;
  const src = a.createBufferSource();
  src.buffer = noise;
  const f = a.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, at);
  f.frequency.exponentialRampToValueAtTime(f1, at + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f).connect(g).connect(a.destination);
  src.start(at, Math.random() * 0.5, dur + 0.05);
}

/** 종이 넘기는 소리 */
export function playFlip(fast = false) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  burst(t, fast ? 0.12 : 0.32, 900, 3200, 0.7, fast ? 0.05 : 0.09);
  if (!fast) burst(t + 0.2, 0.12, 2400, 600, 0.9, 0.05);
}

/** 펜으로 체크 긋는 소리 */
export function playScratch() {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  burst(t, 0.07, 3000, 5000, 2, 0.05, 'highpass');
  burst(t + 0.08, 0.13, 5000, 3500, 2, 0.06, 'highpass');
}

/** 형광펜 뚜껑 '딸깍' */
export function playCap() {
  const a = audio();
  if (!a) return;
  burst(a.currentTime, 0.04, 1800, 1200, 4, 0.12);
}

export function vibrate(pattern: number | number[]) {
  if (getPrefs().haptics) navigator.vibrate?.(pattern);
}
