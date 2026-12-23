'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

function subscribeOnline(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/** The browser's own view of the connection. */
export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
}

export type LoadPhase = 'done' | 'wait' | 'skeleton' | 'slow' | 'offline';

/**
 * done: show the content. wait: the first moments, show nothing. skeleton: genuinely slow.
 * slow / offline: say so and offer a retry.
 */
export function useDelayedLoading(
  loading: boolean,
  { delayMs = 400, slowMs = 8000 }: { delayMs?: number; slowMs?: number } = {},
): LoadPhase {
  const online = useOnline();
  const [stage, setStage] = useState<'wait' | 'skeleton' | 'slow'>('wait');

  useEffect(() => {
    if (!loading) return;
    setStage('wait');
    const first = window.setTimeout(() => setStage('skeleton'), delayMs);
    const second = window.setTimeout(() => setStage('slow'), slowMs);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(second);
    };
  }, [loading, delayMs, slowMs]);

  if (!loading) return 'done';
  if (stage !== 'wait' && !online) return 'offline';
  return stage;
}
