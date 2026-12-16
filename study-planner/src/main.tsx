import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/nanum-pen-script/400.css';
import '@fontsource/gaegu/400.css';
import '@fontsource/gamja-flower/400.css';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './styles/app.css';
import { App } from './ui/App';
import { getPrefs, subscribePrefs } from './data/prefs';

// 오프라인: 배포 빌드에서만 서비스 워커 등록
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  // 고른 손글씨 글꼴은 한가할 때 통째로 받아 둔다
  const FONT_FILE: Record<string, string> = { nanum: 'nanum-pen-script', gaegu: 'gaegu', gamja: 'gamja-flower' };
  const warm = () => navigator.serviceWorker.ready.then((r) => r.active?.postMessage({ type: 'warm-font', match: FONT_FILE[getPrefs().font] }));
  setTimeout(warm, 8000);
  let font = getPrefs().font;
  subscribePrefs(() => {
    if (getPrefs().font === font) return;
    font = getPrefs().font;
    setTimeout(warm, 3000);
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
