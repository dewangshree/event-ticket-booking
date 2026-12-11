import { request, type APIRequestContext } from '@playwright/test';
import type { AuthResponse, Booking, CreateEventRequest, Event } from '../../src/lib/api/types';

/** Thin client over the real API, used to arrange test data. It mirrors docs/API_CONTRACT.md. */

export const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:8088';

export async function apiContext(token?: string): Promise<APIRequestContext> {
  return request.newContext({
    baseURL: `${baseURL}/api/`,
    extraHTTPHeaders: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

async function json<T>(response: Awaited<ReturnType<APIRequestContext['get']>>, what: string): Promise<T> {
  if (!response.ok()) throw new Error(`${what} failed: HTTP ${response.status()} ${await response.text()}`);
  return (await response.json()) as T;
}

export async function login(api: APIRequestContext, email: string, password: string) {
  return json<AuthResponse>(await api.post('auth/login', { data: { email, password } }), 'login');
}

export async function register(api: APIRequestContext, name: string, email: string, password: string) {
  return json<AuthResponse>(await api.post('auth/register', { data: { name, email, password } }), 'register');
}

let counter = 0;

/** A name and code no other test (or earlier run) uses, so tests never depend on each other. */
export function uniqueSuffix() {
  counter += 1;
  return `${Date.now().toString(36)}${process.pid.toString(36)}${counter}`.toUpperCase();
}

/** The app's own request type, so test data cannot drift from what the UI sends. */
export type NewEvent = CreateEventRequest;

export function eventDraft(overrides: Partial<NewEvent> = {}): NewEvent {
  const suffix = uniqueSuffix();
  return {
    code: `E2E-${suffix}`,
    name: `E2E Night ${suffix}`,
    venue: 'Playwright Hall, Pune',
    category: 'CONCERT',
    startsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 499.5,
    availableSeats: 25,
    ...overrides,
  };
}

export async function createEvent(admin: APIRequestContext, overrides: Partial<NewEvent> = {}) {
  return json<Event>(await admin.post('events', { data: eventDraft(overrides) }), 'create event');
}

export async function bookEvent(api: APIRequestContext, eventId: string, tickets: number) {
  return json<Booking>(await api.post(`events/${eventId}/book`, { data: { tickets } }), 'book event');
}

export async function updateEvent(admin: APIRequestContext, eventId: string, changes: Partial<NewEvent>) {
  return json<Event>(await admin.put(`events/${eventId}`, { data: changes }), 'update event');
}

/** A start time a few seconds away: the API only accepts future events, and the test then waits. */
export const startsInSeconds = (seconds: number) => new Date(Date.now() + seconds * 1000).toISOString();

/** Waits (in real time) until an ISO instant has passed, with a small margin for clock skew. */
export async function waitUntilPassed(iso: string) {
  const ms = new Date(iso).getTime() - Date.now() + 750;
  if (ms > 0) await new Promise((resolve) => setTimeout(resolve, ms));
}

/** Best-effort cleanup: an event with confirmed bookings cannot be deleted, which is fine. */
export async function deleteEvent(admin: APIRequestContext, eventId: string) {
  await admin.delete(`events/${eventId}`);
}
