# Event Ticket Booking System

A full-stack ticket booking application built as Incubyte's TDD kata: a NestJS REST API on
PostgreSQL that lets customers find and book tickets for upcoming events and lets admins manage
events and inventory, and **VenuePass**, a React + TypeScript frontend in `frontend/`.

> **Status:** backend complete and tested · frontend complete and tested · deployment pending

|                             |                                                                    |
| --------------------------- | ------------------------------------------------------------------ |
| Live application            | _Pending (deployment follows the frontend phase)_                  |
| API docs (local, via Nginx) | http://localhost:8088/api/docs                                     |
| Test report                 | [`reports/backend/TEST_REPORT.md`](reports/backend/TEST_REPORT.md) |
| Frontend API contract       | [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md)                     |
| Frontend technical notes    | [`docs/FRONTEND.md`](docs/FRONTEND.md)                             |

## Contents

1. [Problem statement](#problem-statement)
2. [Technology stack](#technology-stack)
3. [Architecture](#architecture)
4. [Database design](#database-design)
5. [Business rules and how they are enforced](#business-rules-and-how-they-are-enforced)
6. [Engineering decisions](#engineering-decisions)
7. [Running locally](#running-locally)
8. [Environment variables](#environment-variables)
9. [API overview](#api-overview)
10. [Testing](#testing)
11. [CI](#ci)
12. [Assumptions and clarifications](#assumptions-and-clarifications)
13. [Known limitations](#known-limitations)
14. [Screenshots](#screenshots)
15. [My AI Usage](#my-ai-usage)

## Problem statement

Users register and log in; they browse and search upcoming events (by name, venue, category, date
range and price range), book a number of tickets, see their bookings and cancel them before the event
starts. Admins create, update and delete events and add seats. The hard part is **inventory
correctness**: seats must never be oversold, failed requests must not change inventory, and a
cancellation must return seats exactly once, even when many requests arrive at the same moment.

## Technology stack

| Concern            | Choice                                                                                    |
| ------------------ | ----------------------------------------------------------------------------------------- |
| Runtime / language | Node.js 24, TypeScript 5.9 (`strict`)                                                     |
| Framework          | NestJS 11 (Express)                                                                       |
| Database / ORM     | PostgreSQL 16, Prisma 6.19 (migrations + typed client)                                    |
| Auth               | JWT (`@nestjs/jwt`), bcrypt password hashing, `@nestjs/throttler` on credential endpoints |
| Validation         | class-validator + class-transformer (global whitelist pipe)                               |
| Docs               | Swagger / OpenAPI (`@nestjs/swagger`)                                                     |
| Tests              | Jest 30, Supertest, real PostgreSQL test database                                         |
| Quality            | ESLint (typescript-eslint, type-aware), Prettier                                          |
| Delivery           | Docker (multi-stage), Docker Compose, GitHub Actions                                      |

## Architecture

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

## Running locally

### Prerequisites

Node.js ≥ 22 (developed on 24) and PostgreSQL 16 (or Docker).

### Option A: Docker Compose (Nginx + API + PostgreSQL)

```bash
cp .env.example .env        # optional; defaults work for local use
docker compose up --build
# App http://localhost:8088 · API http://localhost:8088/api · Swagger http://localhost:8088/api/docs

# optional development data (admin + customers + sample events)
docker compose run --rm migrate npx prisma db seed

docker compose down         # stop (add -v to also delete the database volume)
```

Nginx (`infrastructure/nginx/`, image built from `frontend/Dockerfile`) is the only HTTP entry
point (`127.0.0.1:8088`): it serves the compiled SPA and proxies `/api`. The API has no
host port and trusts exactly one proxy hop (`TRUST_PROXY=1`). The `migrate` service runs
`prisma migrate deploy` once the database is healthy, and the API starts only after it succeeds.
PostgreSQL is published on loopback port **5433** (avoids a local PostgreSQL on 5432), and a
`ticketing_test` database is created for the test suite. With the stack running and seeded,
`node infrastructure/smoke-test.mjs` checks every endpoint through Nginx.

### Option B: Node.js with a local PostgreSQL

```bash
cd backend
cp .env.example .env              # set DATABASE_URL / TEST_DATABASE_URL for your PostgreSQL
npm ci
npx prisma migrate deploy         # create the schema
npm run db:seed                   # optional development data
npm run start:dev                 # http://localhost:3000/api
```

The test database (`ticketing_test` by default) only needs to exist; the test run applies the
migrations itself.

### Frontend dev server

```bash
cd frontend
npm ci
npm run dev                       # http://localhost:5173, /api proxied to http://localhost:8088
```

Set `VITE_DEV_API_PROXY` to point the proxy elsewhere (e.g. `http://localhost:3000` for Option B).
See [`docs/FRONTEND.md`](docs/FRONTEND.md).

### Development accounts (seed)

| Role     | Email                                 | Password         |
| -------- | ------------------------------------- | ---------------- |
| Admin    | `admin@ticketing.local`               | `Admin@12345`    |
| Customer | `asha@ticketing.local` (has bookings) | `Customer@12345` |
| Customer | `ravi@ticketing.local`                | `Customer@12345` |

These are development-only defaults (`SEED_*` variables); the seed refuses to run with
`NODE_ENV=production`. Seed data includes sold-out, nearly sold-out, free and past events.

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

## API overview

Swagger UI: `/api/docs`; OpenAPI JSON: `/api/docs-json`. The full contract (types, error codes,
validation rules) is in [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md).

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

## Testing

```bash
cd backend
npm test                    # unit tests (no database needed)
npm run test:integration    # HTTP + PostgreSQL integration and concurrency tests
npm run test:cov            # everything, with coverage (backend/coverage/)
npm run test:report         # everything + reports/backend/TEST_REPORT.md
npm run lint && npm run format:check && npm run typecheck
```

Integration tests boot the real application (same pipeline as production) against the
`*_test` database. Destructive cleanup refuses to run against any database whose name does not end in
`_test`.

### Latest results

From [`reports/backend/TEST_REPORT.md`](reports/backend/TEST_REPORT.md) (generated from a real run):

| Suite                           | Tests   | Result         |
| ------------------------------- | ------- | -------------- |
| Unit                            | 51      | passed         |
| Integration (HTTP + PostgreSQL) | 150     | passed         |
| Concurrency                     | 6       | passed         |
| **Total**                       | **207** | **all passed** |

Coverage of `src/` (excluding DTOs, modules and `main.ts`): **99.3 % statements, 84.4 % branches,
100 % functions, 99.6 % lines**. Most uncovered branches are TypeScript decorator-metadata
helpers in controllers.

The commit history follows Red → Green → Refactor: each `test:` commit was run and failed for the
expected reason before the matching `feat:` commit. The concurrency suite was added after the
implementation as verification, and its commit message says so.

### Frontend

```bash
cd frontend
npm test                    # Vitest + React Testing Library (MSW for HTTP)
npm run test:cov            # with coverage (frontend/coverage/)
npm run test:e2e            # Playwright: frontend requirements and business rules, against the running stack
npm run lint && npm run format:check && npm run typecheck
```

Latest local run: 12 files, **112 tests, all passed**; Playwright end-to-end: **one ordered journey, 7 sections, all
passed** against the real stack (auth, then the full customer side, then admin, then phone). Coverage: 90.3 % statements, 80.8 %
branches, 92.0 % functions, 92.4 % lines. Details in [`docs/FRONTEND.md`](docs/FRONTEND.md#testing).

## CI

[`.github/workflows/frontend-ci.yml`](.github/workflows/frontend-ci.yml) runs `npm ci`, ESLint,
Prettier check, type-check, tests with coverage and the production build. A second job builds the
Nginx + SPA image, runs `nginx -t` inside it and validates `docker-compose.yml`. A third starts the whole stack, seeds it and
runs the Playwright end-to-end suite, uploading the report and traces.

[`.github/workflows/backend-ci.yml`](.github/workflows/backend-ci.yml) runs on pushes to `main` and on
pull requests that touch the backend:

1. `npm ci`, `prisma validate` and `prisma generate`
2. migrations applied to a fresh PostgreSQL 16 service, plus a drift check (`migrate diff --exit-code`)
3. ESLint, Prettier check, `tsc --noEmit`
4. unit, integration and concurrency tests with coverage and JUnit output (uploaded as artifacts)
5. production build
6. a second job that validates `docker-compose.yml` and the Nginx configuration, builds and starts
   the whole stack (waiting for health checks), seeds it and runs `infrastructure/smoke-test.mjs`
   through Nginx

The steps of both jobs were run locally and pass (`actionlint` also reports no issues). The workflow
will run on GitHub once the repository is pushed.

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

## Screenshots

Captured in Chrome from the Docker stack with seed data, during the browser verification run.
More are in [`docs/screenshots/`](docs/screenshots/).

|                                                                      |                                                                |
| -------------------------------------------------------------------- | -------------------------------------------------------------- |
| ![Sign in](docs/screenshots/01-login-1440.png)                       | ![Upcoming events](docs/screenshots/02-discover-1440.png)      |
| Sign in                                                              | Upcoming events                                                |
| ![Filters](docs/screenshots/03-filters-1440.png)                     | ![Booking dialog](docs/screenshots/04-booking-dialog-1440.png) |
| Search and filters (state kept in the URL)                           | Booking dialog with exact total                                |
| ![My bookings](docs/screenshots/06-my-bookings-1440.png)             | ![Event management](docs/screenshots/08-admin-events-1440.png) |
| My bookings                                                          | Admin: event management                                        |
| ![Create validation](docs/screenshots/09-create-validation-1440.png) | ![Mobile](docs/screenshots/12-discover-390.png)                |
| Admin: field-level validation                                        | Mobile (390 px)                                                |

## My AI Usage

### Tools used

| Tool                                                                                                | Used for                                                                                                                                                                                                                                                                                                                |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ChatGPT**                                                                                         | Requirements analysis and planning: turning the assessment into a detailed implementation brief (stack, folder layout, business-rule edge cases, test checklist, status codes, deletion and concurrency expectations).                                                                                                  |
| **Claude Code** (Anthropic; Claude Sonnet 5.5 and Claude Opus 5.5 models, in the VS Code extension) | Implementation. Working from that brief in my terminal, it inspected the environment, chose compatible package versions, wrote the failing tests and then the implementation for each feature, ran the tests, lint and builds, fixed errors, wrote the Docker/CI configuration and documentation, and made the commits. |

### How AI was used

- **Requirements and architecture:** ChatGPT helped me break the assessment down into rules and
  edge cases. Claude Code made the concrete technical choices (e.g. staying on NestJS 11 because
  Nest 12 is ESM-only; conditional `UPDATE` statements for inventory) and explained them in commit
  messages and this README.
- **Tests:** Claude Code wrote each failing test first, ran it to show the expected failure, committed
  it, then implemented the code. It also designed the failure-injection helper (proves rollback) and
  the concurrency tests, and ran a deliberate "naive implementation" experiment to show those tests
  catch overbooking.
- **Debugging:** e.g. body-parser errors reported as 500, spec files inflating coverage gaps,
  TypeScript 7 deprecation warnings shown in the editor, and an npm audit investigation.
- **Every commit** made with AI help carries a `Co-authored-by` trailer.

### How the output was verified

Everything was run, not assumed: the full suite (207 tests) against real PostgreSQL, lint, format
check, type-check, production build, server start-up and health checks, migrations on a fresh
database, schema drift check, seed idempotency, and the full Docker stack (image builds, health
checks, smoke test of every endpoint through Nginx, outage and restart scenarios, persistence). The
GitHub Actions workflow has not run remotely yet; its steps were executed locally.

### Reflection

> **TODO (author):** write your personal reflection here: what AI sped up, where you disagreed with or
> corrected it, what you learned, and what you would do differently. This must be in your own words.

### Human review still required

> **TODO (author):** before submission, personally review and be ready to explain at least: the booking
> and cancellation transactions (`backend/src/bookings/bookings.service.ts`), the deletion race
> (`backend/src/events/events.service.ts`), the guards (`backend/src/auth/guards/`), the migration's
> CHECK constraints, and the test helpers in `backend/test/support/`. Do not tick this off until
> you have done so.

### Chat history

All AI sessions for this assessment are in [`prompts/`](prompts/), as described in
[`prompts/README.md`](prompts/README.md).
