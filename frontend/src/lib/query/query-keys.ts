import type { EventSearchQuery, PageQuery } from '@/lib/api/types';

/**
 * Query-key factory. Every key starts with its resource so one invalidation of
 * `queryKeys.events.all` or `queryKeys.bookings.all` refreshes every view of that resource.
 */
export const queryKeys = {
  me: ['me'] as const,
  events: {
    all: ['events'] as const,
    list: (query: PageQuery) => ['events', 'list', query] as const,
    search: (query: EventSearchQuery) => ['events', 'search', query] as const,
  },
  bookings: {
    all: ['bookings', 'me'] as const,
    list: (query: PageQuery) => ['bookings', 'me', query] as const,
  },
};
