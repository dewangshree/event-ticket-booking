# Technical design

The detailed design behind the [README](../README.md): architecture, database, how each business
rule is enforced, engineering decisions, API, configuration and CI.

## Contents

1. [Architecture](#architecture)
2. [Database design](#database-design)
3. [Business rules and how they are enforced](#business-rules-and-how-they-are-enforced)
4. [Engineering decisions](#engineering-decisions)
5. [API overview](#api-overview)
6. [Environment variables](#environment-variables)
7. [CI](#ci)
8. [Assumptions and clarifications](#assumptions-and-clarifications)
9. [Known limitations](#known-limitations)

## Architecture

### Backend

A **modular monolith**: one deployable NestJS application and one PostgreSQL database, split into
feature modules with narrow responsibilities. Controllers only translate HTTP to service calls;
business rules live in services and small pure functions that are unit-tested on their own.

```text
backend/
├── prisma/
│   ├── schema.prisma          # data model
│   ├── migrations/            # SQL migrations (incl. CHECK constraints)
│   └── seed.ts                # idempotent development data
├── src/
│   ├── auth/                  # register, login, /me, JWT + role guards, decorators
│   ├── users/                 # user persistence and safe user mapping
│   ├── events/                # CRUD, listing, search, add-seats, availability rules
│   ├── bookings/              # booking engine, cancellation, pricing, booking policy
│   ├── health/                # liveness + database readiness
│   ├── common/                # errors, exception filter, validation, pagination, clock, logging
│   ├── config/                # typed, validated environment
│   ├── database/              # PrismaService
│   ├── configure-app.ts       # HTTP pipeline shared by main.ts and the tests
│   └── main.ts
├── test/                      # HTTP + PostgreSQL integration and concurrency tests
│   └── support/               # test app, fixtures, mutable clock, failure injection
├── scripts/write-test-report.mjs
└── Dockerfile
docs/        API contract
reports/     generated test and coverage reports
prompts/     AI session transcripts
```

Request pipeline (identical in production and tests, via `configureApp`): helmet headers and CORS,
100 KB JSON limit, request logging, global `JwtAuthGuard` (secure by default; `@Public()` opts out),
global `RolesGuard` (`@Roles(ADMIN)`), global `ValidationPipe`, controller, service, Prisma, and
finally `AllExceptionsFilter`, which turns every error into one JSON shape.

Module boundaries: `bookings` depends on `events` only through `event-availability.ts` (shared rules
for "not found / already started"); nothing depends on `bookings`. Time-based rules read the current
time from an injectable `Clock`, so tests can pin "now" to an exact instant.

### Frontend (VenuePass)

```text
frontend/src/
├── app/                 # providers, router (lazy routes, auth/admin guards, session restore)
├── features/
│   ├── auth/            # sign-in and registration forms, session handling
│   ├── events/          # Discover page: search, filters in the URL, event cards, Book button
│   ├── bookings/        # booking dialog, My bookings, cancellation
│   └── admin/           # event table, create/edit forms, add seats, delete
├── lib/                 # Axios client, API error normalisation, money and date helpers
├── components/          # UI primitives (Radix), shared form fields, layout and navigation
└── stores/auth-store.ts # the only client-side store (token and user)
```

- **Server data** (events, bookings) lives in TanStack Query; the only client state is the
  session in a small Zustand store. Mutations never retry automatically, so a booking can never
  be sent twice.
- **Filters live in the URL**, so refresh, back/forward and shared links keep them.
- **Forms** use React Hook Form + Zod with the same rules as the API; server errors (for
  example a duplicate event code) are shown on the field they belong to.
- **Nginx** serves the built SPA and proxies `/api`, with a strict Content-Security-Policy.

More detail: [`docs/FRONTEND.md`](FRONTEND.md).

## Database design

```text
users 1 ──< bookings >── 1 events
```

| Table      | Columns (key ones)                                                                                                                                                    | Constraints and indexes                                                                                                                                                                                                       |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`    | `id uuid`, `name`, `email`, `password_hash`, `role` (`CUSTOMER`/`ADMIN`), `created_at`, `updated_at`                                                                  | `email` unique (stored lower-case)                                                                                                                                                                                            |
| `events`   | `id uuid`, `code`, `name`, `venue`, `category`, `starts_at timestamptz`, `ticket_price numeric(10,2)`, `available_seats int`, `deleted_at`, timestamps                | `code` unique; `CHECK available_seats >= 0`; `CHECK ticket_price >= 0`; indexes on `starts_at` and `(category, starts_at)`                                                                                                    |
| `bookings` | `id uuid`, `user_id`, `event_id`, `tickets`, `unit_price numeric(10,2)`, `total_price numeric(12,2)`, `status` (`CONFIRMED`/`CANCELLED`), `booked_at`, `cancelled_at` | FKs with `ON DELETE RESTRICT`; `CHECK tickets >= 1`; `CHECK total_price = unit_price * tickets`; `CHECK (status = 'CANCELLED') = (cancelled_at IS NOT NULL)`; indexes on `(user_id, booked_at DESC)` and `(event_id, status)` |

- All timestamps are `timestamptz` (stored in UTC). Money is `numeric`, never floating point.
- The CHECK constraints are written in the migration SQL (Prisma's schema language cannot express
  them). They are the last line of defence: even a bug in the service layer cannot oversell or store
  an inconsistent total.
- Events are deleted **logically** (`deleted_at`), so booking history always has a valid event.

## Business rules and how they are enforced

| Rule                                                     | Enforcement                                                                                                                                                                                                                         |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unique event code                                        | Unique index; the `P2002` violation becomes `409 EVENT_CODE_TAKEN`. This also covers two admins creating the same code at once (tested with 6 parallel requests). Codes are normalised to upper case, so `abc-1` and `ABC-1` clash. |
| Ticket count is a whole number ≥ 1 and ≤ seats available | DTO validation (`400`) before any database work; seat check inside the atomic update (`409`). Rejected requests leave inventory untouched (asserted in tests).                                                                      |
| No booking of past/started events                        | `starts_at > now` is part of the atomic update's `WHERE` clause. Boundary tested with a pinned clock (1 ms before start succeeds, at start fails).                                                                                  |
| Booking record                                           | User, event, tickets, unit price snapshot, exact decimal total, `booked_at`, status `CONFIRMED`.                                                                                                                                    |
| Cancellation by owner only, before start, once           | Ownership `403`, start time `409`, and a compare-and-set on status (`409 BOOKING_ALREADY_CANCELLED`). Seats are returned in the same transaction.                                                                                   |

### Booking concurrency strategy

Seats are deducted by **one conditional statement** inside a transaction:

```sql
UPDATE events SET available_seats = available_seats - $tickets
WHERE id = $id AND deleted_at IS NULL AND starts_at > $now AND available_seats >= $tickets
RETURNING *;
```

PostgreSQL locks the row. A concurrent request waiting for that lock re-evaluates the `WHERE` clause
against the newly committed row (READ COMMITTED behaviour), so it either still fits or matches zero
rows. There is no read-then-write gap, no in-memory lock, and it stays correct with any number of API
instances. The booking `INSERT` follows in the same transaction; if it fails, the deduction rolls back
(proved by a test that injects a failure into the insert).

The concurrency tests fire real parallel HTTP requests: 20 bookings for 5 seats, oversized
multi-ticket requests, 10 simultaneous cancellations of one booking, 20 concurrent seat additions,
mixed booking/cancel/add traffic (checking `seats + confirmed tickets` stays constant) and
booking-versus-deletion races. As a control, temporarily swapping in a naive read-check-write made
the suite report 20 of 20 bookings succeeding for 5 seats. That experiment was reverted.

### Why the transactions matter

- **Booking:** seat deduction and booking insert must succeed or fail together; otherwise a failed
  insert would silently lose seats.
- **Cancellation:** status flip and seat restoration must be atomic; otherwise a crash between them
  could cancel without returning seats (or the reverse).
- **Cancellation cannot restore seats twice:** `UPDATE bookings SET status = 'CANCELLED' WHERE id = $id
AND status = 'CONFIRMED'`. The second of two concurrent requests matches zero rows and is rejected
  before any seat is returned.
- **Deletion:** the transaction first locks the event row (by setting `deleted_at`), then counts
  confirmed bookings and rolls back if there are any. A concurrent booking either committed first (so
  deletion is refused) or waits and then finds the event deleted (`404`).

### Price history

`unit_price` is copied from the event when booking and `total_price = unit_price × tickets` is
computed with `Decimal`. Later price changes never touch existing bookings (tested), and the CHECK
constraint keeps the total consistent.

### Authorisation and privilege escalation

- `JwtAuthGuard` is global: a new endpoint is protected unless explicitly marked `@Public()`.
- The guard reloads the user on each request, so deleted users lose access and the **database role**
  (not a claim in an old token) decides authorisation.
- Registration has no `role` field. The whitelist pipe rejects unexpected properties, so
  `{ "role": "ADMIN" }` gets `400` and the service always creates `CUSTOMER`. Admins are created
  by the seed (or directly in the database).
- Login answers wrong-password and unknown-email identically (`INVALID_CREDENTIALS`) and still runs a
  bcrypt comparison for unknown emails, to avoid account enumeration. Credential endpoints are rate
  limited.
- The client never supplies prices; only `{ tickets }` is accepted for a booking.

### Event update and deletion policy

- `PUT /api/events/:id` is a **partial** update of details. `availableSeats` is not accepted:
  inventory changes only through bookings, cancellations and `add-seats`, so an edit can never
  oversell or erase sold seats. This still satisfies "update an event's details".
- Events that have already started cannot be updated or receive seats (`409`); they are historical
  records.
- `DELETE` is logical and refused while confirmed bookings exist (`409 EVENT_HAS_ACTIVE_BOOKINGS`),
  because only customers may cancel their bookings. Event codes stay reserved after deletion.

## Engineering decisions

| Decision                                                   | Reasoning                                                                                                                                                                              |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **NestJS**                                                 | Dependency injection and modules give clear boundaries and easy testing; guards, pipes and filters handle auth, validation and errors in one place each.                               |
| **NestJS 11, not 12**                                      | Nest 12 is ESM-only; Jest's ESM support is still experimental. 11.x is maintained and works with ts-jest.                                                                              |
| **PostgreSQL**                                             | Row-level locking, CHECK constraints and exact `numeric` types are exactly what an inventory system needs.                                                                             |
| **Prisma 6.19, not 7**                                     | Mature CommonJS client that works directly with Jest; typed queries; first-class migrations. Prisma 7's driver-adapter migration offered no benefit for this scope.                    |
| **Conditional updates instead of `SELECT ... FOR UPDATE`** | One statement both checks and changes the row, so there is no check-then-act window. It is also simpler to read.                                                                       |
| **Logical deletion**                                       | Booking history must survive; hard deletes would need cascades or orphan rows.                                                                                                         |
| **Injectable clock**                                       | Time rules (start-time boundaries) are tested deterministically without sleeps.                                                                                                        |
| **Integration tests against real PostgreSQL**              | The critical guarantees come from the database (locks, constraints); mocks could not prove them. Pure logic (pricing, policies, search filters, config, error mapping) is unit-tested. |
| **No Redis, queues, microservices or CQRS**                | The database already provides the needed atomicity; extra infrastructure would add failure modes without solving a real problem at this scale.                                         |

## API overview

Swagger UI: `/api/docs`; OpenAPI JSON: `/api/docs-json`. The full contract (types, error codes,
validation rules) is in [`docs/API_CONTRACT.md`](API_CONTRACT.md).

| Method | Path                        | Access        |
| ------ | --------------------------- | ------------- |
| POST   | `/api/auth/register`        | public        |
| POST   | `/api/auth/login`           | public        |
| GET    | `/api/auth/me`              | authenticated |
| GET    | `/api/events`               | authenticated |
| GET    | `/api/events/search`        | authenticated |
| POST   | `/api/events`               | admin         |
| PUT    | `/api/events/:id`           | admin         |
| DELETE | `/api/events/:id`           | admin         |
| POST   | `/api/events/:id/book`      | authenticated |
| POST   | `/api/events/:id/add-seats` | admin         |
| GET    | `/api/bookings/me`          | authenticated |
| POST   | `/api/bookings/:id/cancel`  | booking owner |
| GET    | `/api/health`               | public        |

Errors always look like `{ statusCode, code, message, details?, path, timestamp }`.

## Environment variables

| Variable                                       | Default                                                          | Purpose                                                             |
| ---------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------- |
| `DATABASE_URL`                                 | required                                                         | PostgreSQL connection string                                        |
| `TEST_DATABASE_URL`                            | `postgresql://ticketing:ticketing@localhost:5432/ticketing_test` | Test database; its name must end in `_test`                         |
| `JWT_SECRET`                                   | required, ≥ 32 chars                                             | Token signing key                                                   |
| `JWT_EXPIRES_IN`                               | `1h`                                                             | Token lifetime                                                      |
| `BCRYPT_ROUNDS`                                | `12`                                                             | Password hashing cost                                               |
| `CORS_ORIGINS`                                 | `http://localhost:5173`                                          | Comma-separated allowed origins                                     |
| `AUTH_THROTTLE_LIMIT` / `AUTH_THROTTLE_TTL_MS` | `10` / `60000`                                                   | Login/register attempts per client per window                       |
| `PORT`                                         | `3000`                                                           | HTTP port                                                           |
| `TRUST_PROXY`                                  | `false`                                                          | Reverse-proxy hops in front of the API (`1` behind Nginx in Docker) |
| `NODE_ENV`                                     | `development`                                                    | `development`, `test` or `production` (JSON logs)                   |
| `LOG_LEVEL`                                    | `log`                                                            | `error`, `warn`, `log`, `debug` or `verbose`                        |

The API validates its configuration at start-up and refuses to boot when something is missing or
weak.

## CI

Both workflows run on pushes to `main` and on pull requests that touch their part of the
repository (and can be started by hand), and both are green.

[`.github/workflows/backend-ci.yml`](../.github/workflows/backend-ci.yml):

1. `npm ci`, `prisma validate` and `prisma generate`
2. migrations applied to a fresh PostgreSQL 16 service, plus a drift check (`migrate diff --exit-code`)
3. ESLint, Prettier check, `tsc --noEmit`
4. unit, integration and concurrency tests with coverage and JUnit output (uploaded as artifacts)
5. production build
6. a second job that validates `docker-compose.yml` and the Nginx configuration, builds and starts
   the whole stack (waiting for health checks), seeds it and runs `infrastructure/smoke-test.mjs`
   through Nginx

[`.github/workflows/frontend-ci.yml`](../.github/workflows/frontend-ci.yml):

1. ESLint, Prettier check, type-check, tests with coverage and the production build
2. builds the Nginx + SPA image, runs `nginx -t` inside it and validates `docker-compose.yml`
3. starts the whole stack, seeds it and runs the Playwright journey, uploading the report and traces

## Assumptions and clarifications

- "Upcoming" means `starts_at` is after now; an event that has started is neither listed nor bookable.
- Listings and search are paginated (default 20, max 100) and include sold-out events so the UI can show them.
- Search text matching is case-insensitive "contains"; ranges are inclusive. Date-only values
  (`2027-02-01`) mean midnight UTC.
- Admins may also book tickets (they are users), but may not cancel other users' bookings.
- Seats cannot be added to an event that has started.
- Cancelling returns seats; refunds and payments are out of scope.

## Known limitations

- **Rate limiting is per API instance.** Clients are identified by the address Nginx forwards
  (`TRUST_PROXY=1`); a shared store (e.g. Redis) would be needed for multiple API instances. If
  another proxy/load balancer is added in front of Nginx, adjust `TRUST_PROXY` and the Nginx
  `X-Forwarded-For` header together.
- **Tokens cannot be revoked** before they expire (no refresh/logout list); the lifetime is short
  and deleted users are rejected immediately.
- **Text search uses `ILIKE`** without trigram indexes; fine for this data size.
- **Dependencies:** `npm audit --omit=dev` reports 0 vulnerabilities. Two patched sub-dependencies
  of the Prisma CLI are pinned with npm `overrides` (`effect` 3.22.6, `deepmerge-ts` 8.0.2) instead
  of a major Prisma upgrade. 21 moderate findings remain in dev-only tooling (`glob`/`minimatch`
  via Jest and the Nest CLI, `uuid` via jest-junit). Fixing them needs major upgrades, and they only
  ever process the project's own trusted file patterns.
- **The frontend keeps the token in `sessionStorage`** (survives a refresh, cleared when the tab
  closes). This is mitigated by the strict CSP and the 1-hour token lifetime; an httpOnly cookie
  would need backend changes outside the kata's scope.
- **Not deployed.** Deployment is optional in the assessment; the whole stack runs locally with
  one Docker Compose command.

## Deployment (live demo)

The live demo at https://venuepass-tickets.vercel.app is one Vercel project, configured in
[`vercel.json`](../vercel.json):

- The SPA is built from `frontend/` and served as static files, with the same security headers
  Nginx sends locally (CSP, `X-Frame-Options`, `Referrer-Policy`, ...).
- Every `/api/*` request is rewritten to a Vercel Function ([`api/index.js`](../api/index.js)),
  which runs the compiled NestJS app through
  [`backend/src/serverless.ts`](../backend/src/serverless.ts): the same `configureApp` pipeline
  as the Docker stack, so the frontend and API share one origin (no CORS).
- PostgreSQL is a Neon database (free plan, Singapore, next to the function region `sin1`),
  provisioned through the Vercel integration. The API uses its direct (unpooled) connection;
  migrations run during every deploy (`npm run vercel-build` in `backend/`).
- Secrets (`JWT_SECRET`, database URLs) exist only in Vercel's environment settings, never in
  git; [`.vercelignore`](../.vercelignore) keeps local `.env` files out of uploads.
