import type { QueryClient, QueryKey } from '@tanstack/react-query';

/** Placeholder so the test can import it; implemented in the next commit. */
export async function refreshAfterWrite(queryClient: QueryClient, keys: readonly QueryKey[]) {
  await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
}
