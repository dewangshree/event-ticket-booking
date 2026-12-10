# API contract (for the frontend)

Base URL: `http://localhost:8088/api` (Docker stack, through Nginx; `http://localhost:3000/api` when running the API directly) · Interactive docs: `/api/docs` · OpenAPI JSON: `/api/docs-json`

## Conventions

| Topic | Rule |
|---|---|
| Auth | `Authorization: Bearer <accessToken>` on every endpoint except register, login and health. |
| Token | JWT (HS256), claims `{ sub, role }`, lifetime `JWT_EXPIRES_IN` (default 1h). No refresh token: on `401` send the user to login. |
| Roles | `CUSTOMER` (default for sign-up) and `ADMIN`. Admin-only endpoints return `403` for customers. |
| Money | Decimal **strings** with 2 places (`"1499.50"`). Requests send numbers (`1499.5`). Display the strings; never do money maths on floats. |
| Dates | ISO-8601 UTC strings in responses. Send ISO-8601 with an offset (`2027-02-14T19:30:00.000Z`). |
| IDs | UUID strings. A malformed id in a path returns `400`. |
| Unknown fields | Bodies and query strings with unexpected properties are rejected with `400`. |
| Request id | Every response carries `X-Request-Id`; include it when reporting a problem (it appears in the Nginx and API logs). |
| Pagination | `?page=1&pageSize=20` (`pageSize` max 100). Lists return `{ data: T[], meta: { page, pageSize, total, totalPages } }`. |

### Error shape (every non-2xx response)

```json
{
  "statusCode": 409,
  "code": "INSUFFICIENT_SEATS",
  "message": "Only 2 seat(s) available, 3 requested",
  "details": ["only present for validation errors"],
  "path": "/api/events/<id>/book",
  "timestamp": "2026-12-11T10:00:00.000Z"
}
```

Branch on `code`, show `message`.

| HTTP | `code` values |
|---|---|
| 400 | `VALIDATION_FAILED` |
| 401 | `UNAUTHENTICATED`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN` |
| 404 | `NOT_FOUND`, `EVENT_NOT_FOUND`, `BOOKING_NOT_FOUND` |
| 409 | `EMAIL_ALREADY_REGISTERED`, `EVENT_CODE_TAKEN`, `EVENT_ALREADY_STARTED`, `EVENT_SOLD_OUT`, `INSUFFICIENT_SEATS`, `EVENT_HAS_ACTIVE_BOOKINGS`, `BOOKING_ALREADY_CANCELLED`, `CONFLICT` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 429 | `TOO_MANY_REQUESTS` (register/login only) |
| 500 | `INTERNAL_ERROR` |
| 503 | `SERVICE_UNAVAILABLE`: database unavailable or busy, or the API itself unreachable (answered by Nginx). Safe to retry. |

## Shared types

```ts
type Role = 'CUSTOMER' | 'ADMIN';
type EventCategory = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE' | 'COMEDY' | 'OTHER';
type BookingStatus = 'CONFIRMED' | 'CANCELLED';

interface User { id: string; name: string; email: string; role: Role; createdAt: string }
interface AuthResponse { accessToken: string; user: User }

interface Event {
  id: string;
  code: string;          // unique, upper-case
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;      // ISO-8601 UTC
  ticketPrice: string;   // "1499.50"
  availableSeats: number;
  isSoldOut: boolean;    // availableSeats === 0
  hasStarted: boolean;   // startsAt <= now
  createdAt: string;
  updatedAt: string;
}

interface Booking {
  id: string;
  event: Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
  tickets: number;
  unitPrice: string;     // price per ticket at booking time
  totalPrice: string;    // unitPrice x tickets
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  canCancel: boolean;    // CONFIRMED and event not started: show the Cancel button
}

interface Page<T> { data: T[]; meta: { page: number; pageSize: number; total: number; totalPages: number } }
```

UI rule for the **Book** button: disable when `isSoldOut || hasStarted`.

## Endpoints

### Auth (public)

| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| POST | `/auth/register` | `{ name, email, password }` | `201 AuthResponse` | 400, 409 `EMAIL_ALREADY_REGISTERED`, 429 |
| POST | `/auth/login` | `{ email, password }` | `200 AuthResponse` | 400, 401 `INVALID_CREDENTIALS`, 429 |
| GET | `/auth/me` | | `200 User` | 401 |

Validation: `name` 1–100 chars; `email` valid (stored trimmed and lower-case); `password` 8–72 chars with at least one letter and one digit. A `role` field is rejected (`400`), so sign-up always creates a customer.

### Events (authenticated)

| Method | Path | Role | Body / query | Success | Errors |
|---|---|---|---|---|---|
| GET | `/events` | any | `page`, `pageSize` | `200 Page<Event>` (upcoming, soonest first, sold-out included) | 400, 401 |
| GET | `/events/search` | any | `name`, `venue` (case-insensitive contains), `category`, `from`, `to` (ISO, inclusive), `minPrice`, `maxPrice` (inclusive), `page`, `pageSize` | `200 Page<Event>` (upcoming only) | 400 (bad value, `from > to`, `minPrice > maxPrice`), 401 |
| POST | `/events` | ADMIN | `{ code, name, venue, category, startsAt, ticketPrice, availableSeats }` | `201 Event` | 400, 401, 403, 409 `EVENT_CODE_TAKEN` |
| PUT | `/events/:id` | ADMIN | any subset of `{ code, name, venue, category, startsAt, ticketPrice }` (at least one) | `200 Event` | 400, 401, 403, 404, 409 `EVENT_CODE_TAKEN` / `EVENT_ALREADY_STARTED` |
| DELETE | `/events/:id` | ADMIN | | `204` | 400, 401, 403, 404, 409 `EVENT_HAS_ACTIVE_BOOKINGS` |
| POST | `/events/:id/add-seats` | ADMIN | `{ seats }` (whole number ≥ 1) | `200 Event` | 400, 401, 403, 404, 409 `EVENT_ALREADY_STARTED` |

Field rules for create/update: `code` 3–40 letters, digits or dashes (case-insensitive, stored upper-case); `name`, `venue` ≤ 150 chars; `startsAt` must be in the future; `ticketPrice` 0–1,000,000 with at most 2 decimals; `availableSeats` whole number ≥ 0. `availableSeats` is **not** accepted by `PUT` (use add-seats).

### Bookings (authenticated)

| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| POST | `/events/:id/book` | `{ tickets }` (whole number ≥ 1) | `201 Booking` | 400, 401, 404 `EVENT_NOT_FOUND`, 409 `EVENT_SOLD_OUT` / `INSUFFICIENT_SEATS` / `EVENT_ALREADY_STARTED` |
| GET | `/bookings/me` | `page`, `pageSize` | `200 Page<Booking>` (newest first, confirmed and cancelled) | 400, 401 |
| POST | `/bookings/:id/cancel` | | `200 Booking` (status `CANCELLED`) | 400, 401, 403 (not your booking), 404 `BOOKING_NOT_FOUND`, 409 `BOOKING_ALREADY_CANCELLED` / `EVENT_ALREADY_STARTED` |

Prices are always taken from the database; sending `unitPrice`/`totalPrice` is rejected.

### Health (public)

`GET /health` → `200 { status: 'ok', database: 'up', uptimeSeconds, timestamp }`, or `503` with `status: 'degraded'`.

## Suggested TanStack Query keys

`['me']`, `['events', { page }]`, `['events', 'search', filters]`, `['bookings', 'me', { page }]`. After book, cancel, add-seats, update or delete, invalidate `['events']` and `['bookings', 'me']`.
