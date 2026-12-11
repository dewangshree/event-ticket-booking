import { apiClient } from '@/lib/api/client';
import type { Booking, Page, PageQuery } from '@/lib/api/types';

/** Only the ticket count is sent: prices always come from the database. */
export async function bookEvent(eventId: string, tickets: number): Promise<Booking> {
  const { data } = await apiClient.post<Booking>(`/events/${encodeURIComponent(eventId)}/book`, { tickets });
  return data;
}

export async function listMyBookings(query: PageQuery, signal?: AbortSignal): Promise<Page<Booking>> {
  const { data } = await apiClient.get<Page<Booking>>('/bookings/me', { params: query, signal });
  return data;
}

export async function cancelBooking(bookingId: string): Promise<Booking> {
  const { data } = await apiClient.post<Booking>(`/bookings/${encodeURIComponent(bookingId)}/cancel`);
  return data;
}
