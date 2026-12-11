import { apiClient } from '@/lib/api/client';
import type {
  CreateEventRequest,
  Event,
  EventSearchQuery,
  Page,
  PageQuery,
  UpdateEventRequest,
} from '@/lib/api/types';

export async function listEvents(query: PageQuery, signal?: AbortSignal): Promise<Page<Event>> {
  const { data } = await apiClient.get<Page<Event>>('/events', { params: query, signal });
  return data;
}

export async function searchEvents(query: EventSearchQuery, signal?: AbortSignal): Promise<Page<Event>> {
  const { data } = await apiClient.get<Page<Event>>('/events/search', { params: query, signal });
  return data;
}

export async function createEvent(body: CreateEventRequest): Promise<Event> {
  const { data } = await apiClient.post<Event>('/events', body);
  return data;
}

export async function updateEvent(id: string, body: UpdateEventRequest): Promise<Event> {
  const { data } = await apiClient.put<Event>(`/events/${encodeURIComponent(id)}`, body);
  return data;
}

export async function deleteEvent(id: string): Promise<void> {
  await apiClient.delete(`/events/${encodeURIComponent(id)}`);
}

export async function addSeats(id: string, seats: number): Promise<Event> {
  const { data } = await apiClient.post<Event>(`/events/${encodeURIComponent(id)}/add-seats`, { seats });
  return data;
}
