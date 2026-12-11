import type { QueryClient, QueryKey } from '@tanstack/react-query';

/**
 * Refreshes every query under `keys` after a write (book, cancel, create, edit, delete...).
 *
 * Requests already in flight are cancelled first: they may have read the data before the write
 * committed, and TanStack Query would otherwise reuse a query's first request instead of
 * starting a new one, leaving the screen on pre-write data until the next poll.
 */
export async function refreshAfterWrite(queryClient: QueryClient, keys: readonly QueryKey[]) {
  await Promise.all(keys.map((queryKey) => queryClient.cancelQueries({ queryKey })));
  await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
}
