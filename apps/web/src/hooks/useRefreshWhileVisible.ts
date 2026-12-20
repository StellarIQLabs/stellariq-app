'use client';

import { useEffect, useRef } from 'react';

export const REFRESH_INTERVAL_MS = 30_000;

/**
 * Calls `load` once on mount, then every `intervalMs` while the document is
 * visible. Polling stops when the tab is hidden and resumes with an immediate
 * refresh when it becomes visible again. Each call gets an AbortSignal that is
 * aborted when the next refresh starts or the component unmounts.
 */
export function useRefreshWhileVisible(
  load: (signal: AbortSignal) => void,
  intervalMs: number = REFRESH_INTERVAL_MS,
): void {
  const loadRef = useRef(load);

  useEffect(() => {
    loadRef.current = load;
  }, [load]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let ctrl: AbortController | undefined;

    const refresh = () => {
      ctrl?.abort();
      ctrl = new AbortController();
      loadRef.current(ctrl.signal);
    };
    const start = () => {
      if (timer === undefined) timer = setInterval(refresh, intervalMs);
    };
    const stop = () => {
      if (timer !== undefined) {
        clearInterval(timer);
        timer = undefined;
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refresh();
        start();
      } else {
        stop();
      }
    };

    refresh();
    if (document.visibilityState === 'visible') start();
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      stop();
      ctrl?.abort();
    };
  }, [intervalMs]);
}
