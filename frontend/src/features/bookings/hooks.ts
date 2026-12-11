import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/query-keys';
import { bookEvent, cancelBooking, listMyBookings } from './api';

/**
 * Booking is never optimistic and never retried automatically. Whatever the outcome
 * (success, conflict, lost response) availability and booking history are refetched, because
 * either may have changed on the server.
 */
export function useBookEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, tickets }: { eventId: string; tickets: number }) => bookEvent(eventId, tickets),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.events.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all }),
      ]),
  });
}

export const BOOKINGS_PAGE_SIZE = 20;

export function useMyBookings(page: number) {
  const query = { page, pageSize: BOOKINGS_PAGE_SIZE };
  return useQuery({
    queryKey: queryKeys.bookings.list(query),
    queryFn: ({ signal }) => listMyBookings(query, signal),
    placeholderData: keepPreviousData,
  });
}

/** Cancellation is confirmed by the server before the UI changes; seats are then refetched. */
export function useCancelBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelBooking,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.events.all }),
      ]),
  });
}
