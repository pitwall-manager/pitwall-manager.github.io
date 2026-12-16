import { liveQuery } from 'dexie';
import { useEffect, useSyncExternalStore } from 'react';

/**
 * 키별 Dexie liveQuery 캐시. 여러 컴포넌트가 같은 날짜를 그려도 한 번만 읽고,
 * 미리 구독(prefetch)해 두면 페이지 넘김 때 옆 페이지가 빈 화면 없이 바로 보인다.
 */
export function createLiveStore<T>(load: (key: string) => Promise<T>, keepMs = 30_000) {
  interface Entry { data?: T; listeners: Set<() => void>; refs: number; sub?: { unsubscribe(): void }; timer?: ReturnType<typeof setTimeout> }
  const cache = new Map<string, Entry>();

  const acquire = (key: string, cb: () => void) => {
    let e = cache.get(key);
    if (!e) {
      e = { listeners: new Set(), refs: 0 };
      cache.set(key, e);
    }
    const entry = e;
    clearTimeout(entry.timer);
    entry.refs++;
    entry.listeners.add(cb);
    if (!entry.sub) {
      entry.sub = liveQuery(() => load(key)).subscribe({
        next: (d) => {
          entry.data = d;
          entry.listeners.forEach((l) => l());
        },
        error: (err) => console.error(err),
      });
    }
    return () => {
      entry.listeners.delete(cb);
      entry.refs--;
      if (entry.refs <= 0) {
        entry.timer = setTimeout(() => {
          entry.sub?.unsubscribe();
          cache.delete(key);
        }, keepMs);
      }
    };
  };

  function use(key: string): T | undefined {
    return useSyncExternalStore(
      (cb) => acquire(key, cb),
      () => cache.get(key)?.data,
    );
  }

  /** 화면에 없지만 곧 보일 키들을 미리 읽어 둔다 */
  function usePrefetch(keys: string[]) {
    const sig = keys.join('|');
    useEffect(() => {
      const releases = keys.map((k) => acquire(k, () => {}));
      return () => releases.forEach((r) => r());
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sig]);
  }

  return { use, usePrefetch };
}
