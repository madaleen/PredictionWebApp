import { useLayoutEffect } from 'react';

export function useScrollRestoration(ref: React.RefObject<HTMLDivElement | null>, enabled: boolean) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const y = sessionStorage.getItem('feed:returnY');
    if (!y) return;
    requestAnimationFrame(() => {
      window.scrollTo(0, Number(y));
    });
    sessionStorage.removeItem('feed:returnY');
  }, [enabled]);
}
