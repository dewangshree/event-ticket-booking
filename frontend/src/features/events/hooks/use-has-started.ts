import { useEffect, useReducer } from 'react';
import { hasStarted } from '@/lib/datetime';

/** setTimeout's limit (about 24.8 days); later starts are picked up by the regular refresh. */
const MAX_TIMEOUT_MS = 2_147_483_647;

/**
 * Whether an event has started, re-rendering at the start time itself, so a Book button closes
 * the moment the event starts instead of at the next background refresh.
 */
export function useHasStarted(startsAt: string): boolean {
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const started = hasStarted(startsAt);

  useEffect(() => {
    if (started) return;
    const wait = new Date(startsAt).getTime() - Date.now() + 1;
    if (wait > MAX_TIMEOUT_MS) return;
    const timer = setTimeout(rerender, Math.max(0, wait));
    return () => clearTimeout(timer);
  }, [startsAt, started]);

  return started;
}
