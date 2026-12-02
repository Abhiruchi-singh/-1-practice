import { useLayoutEffect, useRef } from 'react';

/**
 * Keeps --app-chrome-h in sync with the real header height so the content
 * flex area gets the remaining space (WhatsApp-style flow layout).
 */
export function useFillAvailableHeight() {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const syncChrome = () => {
      const headerEl =
        document.querySelector('.app-shell__chrome') || document.querySelector('header');
      if (!headerEl) return;
      const h = Math.round(headerEl.getBoundingClientRect().height) || 60;
      document.documentElement.style.setProperty('--app-chrome-h', `${h}px`);
    };

    syncChrome();
    requestAnimationFrame(syncChrome);

    const observer = new ResizeObserver(syncChrome);
    const headerEl =
      document.querySelector('.app-shell__chrome') || document.querySelector('header');
    if (headerEl) observer.observe(headerEl);

    window.addEventListener('resize', syncChrome);
    window.visualViewport?.addEventListener('resize', syncChrome);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', syncChrome);
      window.visualViewport?.removeEventListener('resize', syncChrome);
    };
  }, []);

  return ref;
}
