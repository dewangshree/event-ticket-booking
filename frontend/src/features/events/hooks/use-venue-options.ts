import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/query-keys';
import { listEvents } from '../api';

/** The API's largest page; the venue list covers the next 100 upcoming events. */
const VENUE_SOURCE = { page: 1, pageSize: 100 } as const;

const distinctSorted = (values: Iterable<string>) =>
  [...new Set(values)].sort((a, b) => a.localeCompare(b, 'en-IN', { sensitivity: 'base' }));

/**
 * Venue choices for the filter. There is no venues endpoint, so they are the distinct venues of
 * upcoming events. A venue already in the URL is always offered, so shared links keep working.
 */
export function useVenueOptions(current: string): string[] {
  const { data = [] } = useQuery({
    queryKey: queryKeys.events.list(VENUE_SOURCE),
    queryFn: ({ signal }) => listEvents(VENUE_SOURCE, signal),
    select: (page) => page.data.map((event) => event.venue),
  });
  const selected = current.trim();
  return distinctSorted(selected ? [...data, selected] : data);
}
