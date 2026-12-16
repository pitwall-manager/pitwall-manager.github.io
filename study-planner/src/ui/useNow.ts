import { useEffect, useState } from 'react';

/** 화면 갱신용 시계. 계산은 항상 타임스탬프 기준이라 간격은 표시 빈도일 뿐. 탭 복귀 시 즉시 갱신. */
export function useNow(intervalMs: number) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = setInterval(tick, intervalMs);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, [intervalMs]);
  return now;
}
