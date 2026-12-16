/* 오프라인용 서비스 워커 — 빌드 때 PRECACHE / VERSION 이 채워진다 */
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const FONTS = __FONTS__;
const SHELL = 'shell-' + VERSION;
const RUNTIME = 'runtime-v1'; // 폰트 조각 등: 버전이 바뀌어도 유지
const MUSIC = 'music-v1';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== RUNTIME && k !== MUSIC).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 공부 음악 (Wikimedia Commons): 한 번 받은 곡은 저장해 두고 오프라인에서도 재생
  if (url.hostname === 'upload.wikimedia.org' && !req.headers.has('range')) {
    e.respondWith(
      caches.open(MUSIC).then((c) => c.match(req.url).then((hit) => hit || fetch(req.url, { mode: 'cors' }).then((res) => {
        if (res.ok && res.status === 200) c.put(req.url, res.clone());
        return res;
      }))),
    );
    return;
  }
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // 페이지: 네트워크 우선, 오프라인이면 저장된 셸
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(SHELL).then((c) => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html', { ignoreSearch: true, ignoreVary: true })),
    );
    return;
  }
  // 정적 파일: 캐시 우선, 없으면 받아서 저장 (해시 이름이라 안전)
  e.respondWith(
    caches.match(req, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(RUNTIME).then((c) => c.put(req, copy));
      }
      return res;
    })),
  );
});

// 손글씨 글꼴 조각을 미리 받아 두기 (오프라인에서 처음 쓰는 글자도 손글씨로)
self.addEventListener('message', (e) => {
  if (e.data?.type !== 'warm-font') return;
  const want = FONTS.filter((f) => f.includes(e.data.match));
  e.waitUntil((async () => {
    const c = await caches.open(RUNTIME);
    for (const f of want) {
      if (await c.match(f, { ignoreVary: true })) continue;
      try {
        const res = await fetch(f);
        if (res.ok) await c.put(f, res);
      } catch { return; }
    }
  })());
});
