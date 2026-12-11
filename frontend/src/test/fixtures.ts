import type { Booking, Event, Page, User } from '@/lib/api/types';

/** API-shaped test data. Shapes follow docs/API_CONTRACT.md exactly. */

export const customer: User = {
  id: '6f1c9a52-0b7e-4c1e-9d2b-1a2b3c4d5e01',
  name: 'Asha Verma',
  email: 'asha@example.com',
  role: 'CUSTOMER',
  createdAt: '2026-12-01T09:00:00.000Z',
};

export const admin: User = {
  id: '6f1c9a52-0b7e-4c1e-9d2b-1a2b3c4d5e02',
  name: 'Admin User',
  email: 'admin@example.com',
  role: 'ADMIN',
  createdAt: '2026-12-01T09:00:00.000Z',
};

let sequence = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++sequence).padStart(12, '0')}`;

export function makeEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: uuid(),
    code: `EVT-${sequence}`,
    name: 'Ritviz Live in Pune',
    venue: 'Mahalaxmi Lawns, Pune',
    category: 'CONCERT',
    startsAt: '2099-02-14T14:00:00.000Z',
    ticketPrice: '1499.50',
    availableSeats: 120,
    isSoldOut: false,
    hasStarted: false,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
    ...overrides,
  };
}

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  const event = makeEvent();
  return {
    id: uuid(),
    event: {
      id: event.id,
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: event.startsAt,
    },
    tickets: 2,
    unitPrice: '1499.50',
    totalPrice: '2999.00',
    status: 'CONFIRMED',
    bookedAt: '2026-12-10T10:00:00.000Z',
    cancelledAt: null,
    canCancel: true,
    ...overrides,
  };
}

export function page<T>(data: T[], overrides: Partial<Page<T>['meta']> = {}): Page<T> {
  return {
    data,
    meta: { page: 1, pageSize: 20, total: data.length, totalPages: data.length ? 1 : 0, ...overrides },
  };
}

/** An unsigned JWT-shaped token with a future `exp`, enough for the client's expiry check. */
export function fakeToken(expiresInSeconds = 3600): string {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '');
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: 'user', exp })}.signature`;
}

export function apiError(statusCode: number, code: string, message: string, details?: string[]) {
  return {
    statusCode,
    code,
    message,
    ...(details ? { details } : {}),
    path: '/api/test',
    timestamp: '2026-12-11T10:00:00.000Z',
  };
}
