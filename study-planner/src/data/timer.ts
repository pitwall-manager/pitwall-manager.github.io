import { useLiveQuery } from 'dexie-react-hooks';
import { pauseSession, resumeSession, splitSessionByDay, startSession, stopSession, elapsedMs } from '../core/timer';
import { db, uid, type Session } from './db';
import { getPrefs } from './prefs';
import { pause as pauseMusic, play as playMusic } from './music';

/** '타이머랑 같이 재생'을 켰으면 음악도 함께 (버튼 누른 순간에 불러야 브라우저가 재생을 허락) */
const withMusic = (on: boolean) => {
  if (!getPrefs().musicWithTimer) return;
  if (on) playMusic();
  else pauseMusic();
};

/** 진행 중(종료 안 된) 세션 — DB가 곧 타이머 상태라서 앱을 껐다 켜도 이어진다 */
export async function getActiveSession(): Promise<Session | undefined> {
  return db.sessions.filter((s) => s.end === null).first();
}

export function useActiveSession(): Session | undefined | null {
  // undefined = 로딩 중, null = 없음
  return useLiveQuery(async () => (await getActiveSession()) ?? null, []);
}

export async function startTimer(subjectId: string) {
  withMusic(true);
  await db.transaction('rw', db.sessions, async () => {
    const active = await getActiveSession();
    if (active) await finish(active);
    await db.sessions.add(startSession(uid(), subjectId, Date.now()));
  });
}

export async function pauseTimer(id: string) {
  withMusic(false);
  const s = await db.sessions.get(id);
  if (s) await db.sessions.put(pauseSession(s, Date.now()));
}

export async function resumeTimer(id: string) {
  withMusic(true);
  const s = await db.sessions.get(id);
  if (s) await db.sessions.put(resumeSession(s, Date.now()));
}

async function finish(s: Session): Promise<boolean> {
  const done = stopSession(s, Date.now());
  // 1분도 안 된 기록은 남기지 않음
  if (elapsedMs(done, done.end!) < 60_000) {
    await db.sessions.delete(s.id);
    return false;
  }
  await db.sessions.bulkPut(splitSessionByDay(done));
  return true;
}

export const SESSION_ENDED = 'planner:session-ended';

export async function stopTimer(id: string) {
  withMusic(false);
  const s = await db.sessions.get(id);
  if (!s) return;
  const saved = await db.transaction('rw', db.sessions, () => finish(s));
  if (saved) window.dispatchEvent(new Event(SESSION_ENDED));
}

export async function saveSession(s: Session) {
  await db.sessions.put(s);
}

export async function deleteSession(id: string) {
  await db.sessions.delete(id);
}

export async function addSession(subjectId: string, start: number, end: number) {
  await db.sessions.add({ id: uid(), subjectId, start, end, pauses: [] });
}
