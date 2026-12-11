/** Wire types, mirroring docs/API_CONTRACT.md exactly. Money is a decimal string, dates are ISO-8601 UTC. */

export type Role = 'CUSTOMER' | 'ADMIN';
export type EventCategory = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE' | 'COMEDY' | 'OTHER';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export const EVENT_CATEGORIES: readonly EventCategory[] = [
  'CONCERT',
  'CONFERENCE',
  'SPORTS',
  'THEATRE',
  'COMEDY',
  'OTHER',
];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface Event {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: string;
  availableSeats: number;
  isSoldOut: boolean;
  hasStarted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  event: Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
  tickets: number;
  unitPrice: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
}

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Page<T> {
  data: T[];
  meta: PageMeta;
}

export interface PageQuery {
  page?: number;
  pageSize?: number;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface EventSearchQuery extends PageQuery {
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface CreateEventRequest {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: number;
  availableSeats: number;
}

export type UpdateEventRequest = Partial<Omit<CreateEventRequest, 'availableSeats'>>;
