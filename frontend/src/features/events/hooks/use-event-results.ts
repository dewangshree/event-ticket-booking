import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { liveQueryOptions } from '@/lib/query/live-refresh';
import { queryKeys } from '@/lib/query/query-keys';
import { listEvents, searchEvents } from '../api';
import { hasActiveFilters, toSearchQuery, type EventFilters } from '../filters';

export const EVENTS_PAGE_SIZE = 12;

/**
 * Plain listing when nothing is filtered, server-side search otherwise. Disabled while the
 * filters are invalid (e.g. a shared link with min > max), so a doomed request is never sent.
 */
export function useEventResults(filters: EventFilters, enabled = true) {
  const filtered = hasActiveFilters(filters);
  const query = toSearchQuery(filters, EVENTS_PAGE_SIZE);
  const pageQuery = { page: filters.page, pageSize: EVENTS_PAGE_SIZE };

  return useQuery({
    queryKey: filtered ? queryKeys.events.search(query) : queryKeys.events.list(pageQuery),
    // TanStack aborts the request (AbortSignal) when its key is superseded, so a slow stale
    // response can never overwrite newer results.
    queryFn: ({ signal }) => (filtered ? searchEvents(query, signal) : listEvents(pageQuery, signal)),
    placeholderData: keepPreviousData,
    ...liveQueryOptions,
    enabled,
  });
}
