import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addSeats,
  createEvent,
  deleteEvent,
  listEvents,
  searchEvents,
  updateEvent,
} from '@/features/events/api';
import type { UpdateEventRequest } from '@/lib/api/types';
import { liveQueryOptions } from '@/lib/query/live-refresh';
import { queryKeys } from '@/lib/query/query-keys';
import { refreshAfterWrite } from '@/lib/query/refresh-after-write';

export const ADMIN_PAGE_SIZE = 20;

/** The API lists upcoming events only (GET /events and /events/search); see docs/FRONTEND.md. */
export function useAdminEvents(page: number, name: string) {
  const term = name.trim();
  const pageQuery = { page, pageSize: ADMIN_PAGE_SIZE };
  const searchQuery = { ...pageQuery, name: term };
  return useQuery({
    queryKey: term ? queryKeys.events.search(searchQuery) : queryKeys.events.list(pageQuery),
    queryFn: ({ signal }) => (term ? searchEvents(searchQuery, signal) : listEvents(pageQuery, signal)),
    placeholderData: keepPreviousData,
    ...liveQueryOptions,
  });
}

/** Every admin write refreshes all event views; edits and deletes also touch booking history. */
function useInvalidateAfterWrite() {
  const queryClient = useQueryClient();
  return () => refreshAfterWrite(queryClient, [queryKeys.events.all, queryKeys.bookings.all]);
}

export function useCreateEvent() {
  const invalidate = useInvalidateAfterWrite();
  return useMutation({ mutationFn: createEvent, onSuccess: invalidate });
}

export function useUpdateEvent() {
  const invalidate = useInvalidateAfterWrite();
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: UpdateEventRequest }) => updateEvent(id, changes),
    onSettled: invalidate,
  });
}

export function useAddSeats() {
  const invalidate = useInvalidateAfterWrite();
  return useMutation({
    mutationFn: ({ id, seats }: { id: string; seats: number }) => addSeats(id, seats),
    onSettled: invalidate,
  });
}

export function useDeleteEvent() {
  const invalidate = useInvalidateAfterWrite();
  return useMutation({ mutationFn: deleteEvent, onSettled: invalidate });
}
