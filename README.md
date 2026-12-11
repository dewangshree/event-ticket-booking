# VenuePass: Event Ticket Booking System

A full-stack ticket booking app built test-first for **Incubyte's TDD kata**. Customers find
upcoming events, book tickets and cancel bookings; admins create, update and delete events and
add seats. A **NestJS + PostgreSQL** API guarantees that seats are never oversold, even under
concurrent requests, and **VenuePass**, a **React + Tailwind** single-page app, puts it all in the
browser.

[![Backend CI](https://github.com/dewangshree/event-ticket-booking/actions/workflows/backend-ci.yml/badge.svg)](https://github.com/dewangshree/event-ticket-booking/actions/workflows/backend-ci.yml)
[![Frontend CI](https://github.com/dewangshree/event-ticket-booking/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/dewangshree/event-ticket-booking/actions/workflows/frontend-ci.yml)
![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Tests](https://img.shields.io/badge/tests-327_passing-brightgreen)

|                                  |                                                                                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Source**                       | https://github.com/dewangshree/event-ticket-booking                                                                                                          |
| **Live app**                     | Not deployed (optional in the assessment). Runs locally with one command, see [Quick start](#quick-start)                                                    |
| **App / API / API docs (local)** | http://localhost:8088 · http://localhost:8088/api · http://localhost:8088/api/docs (Swagger)                                                                 |
| **Test reports**                 | Backend: [`reports/backend/TEST_REPORT.md`](reports/backend/TEST_REPORT.md) · Frontend: [`reports/frontend/TEST_REPORT.md`](reports/frontend/TEST_REPORT.md) |
| **API contract**                 | [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md)                                                                                                               |
| **Frontend notes**               | [`docs/FRONTEND.md`](docs/FRONTEND.md)                                                                                                                       |
| **AI chat history**              | [`prompts/`](prompts/)                                                                                                                                       |

---

## Contents

1. [Quick start](#quick-start)
2. [Demo accounts](#demo-accounts)
3. [Requirements coverage](#requirements-coverage)
4. [Features](#features)
5. [Tech stack](#tech-stack)
6. [Project structure](#project-structure)
7. [Running locally](#running-locally)
8. [Environment variables](#environment-variables)
9. [Architecture](#architecture)
10. [Database design](#database-design)
11. [Business rules and how they are enforced](#business-rules-and-how-they-are-enforced)
12. [Engineering decisions](#engineering-decisions)
13. [API overview](#api-overview)
14. [Testing and test reports](#testing-and-test-reports)
15. [CI](#ci)
16. [Assumptions and clarifications](#assumptions-and-clarifications)
17. [Known limitations](#known-limitations)
18. [Screenshots](#screenshots)
19. [My AI Usage](#my-ai-usage)

---

## Quick start

Needs Docker. Starts PostgreSQL, the API and Nginx (which serves the frontend):

```bash
git clone https://github.com/dewangshree/event-ticket-booking.git
cd event-ticket-booking
docker compose up -d --build --wait
docker compose run --rm migrate npx prisma db seed   # demo accounts and sample events
```

Open **http://localhost:8088**. Stop with `docker compose down`. To run without Docker, see
[Running locally](#running-locally).

## Demo accounts

Created by the seed (development only; the seed refuses to run with `NODE_ENV=production`):

| Role                    | Email                   | Password         |
| ----------------------- | ----------------------- | ---------------- |
| Admin                   | `admin@ticketing.local` | `Admin@12345`    |
| Customer (has bookings) | `asha@ticketing.local`  | `Customer@12345` |
| Customer                | `ravi@ticketing.local`  | `Customer@12345` |

The seed includes sold-out, nearly sold-out, free and past events, so every state can be seen.

---

## Requirements coverage

Every requirement of the assessment, where it is implemented and how it is proved.

### Backend API

| Requirement                                                                       | Status | Proved by                                                                                                                           |
| --------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Register and log in (JWT)                                                         | ✅     | `POST /api/auth/register`, `POST /api/auth/login`; integration tests + Playwright section 1                                         |
| List upcoming events; search by name, venue, category, date range and price range | ✅     | `GET /api/events`, `GET /api/events/search`; integration tests + Playwright section 3                                               |
| Admin: add, update and delete events, add seats                                   | ✅     | `POST/PUT/DELETE /api/events`, `POST /api/events/:id/add-seats` (admin only); integration tests + Playwright section 6              |
| Book tickets; list and cancel my bookings                                         | ✅     | `POST /api/events/:id/book`, `GET /api/bookings/me`, `POST /api/bookings/:id/cancel`; integration, concurrency and Playwright tests |
| PostgreSQL persistence                                                            | ✅     | Prisma migrations with CHECK constraints; tests run against a real PostgreSQL                                                       |

### Business rules

| Rule                                                                                                       | Status | Proved by                                                                                                                                                    |
| ---------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Unique event code**: adding or updating with an existing code is rejected with a clear error             | ✅     | `409 EVENT_CODE_TAKEN` (case-insensitive, also under 6 parallel requests); Playwright: error on the code field on create and on edit                         |
| **Ticket count**: whole number, at least 1, not more than seats available; seats unchanged on rejection    | ✅     | `400` / `409`, inventory asserted unchanged; Playwright: 0, 1.5 and too many rejected in the form _and_ by the server, seats unchanged                       |
| **No past events**: an event that has started cannot be booked                                             | ✅     | `starts_at > now` inside the atomic update (boundary tested to the millisecond); Playwright: booking closes when the event starts, server refuses with `409` |
| **Booking record**: user, event, tickets, total (price at booking × tickets), booking time, status         | ✅     | Price snapshot + exact decimal total + DB CHECK; Playwright: the record keeps its price after the admin changes it                                           |
| **Cancellation**: only by its owner, only before the start, marks it cancelled, returns seats, never twice | ✅     | `403` / `409`, compare-and-set on status (10 simultaneous cancels return seats once); Playwright: all five parts, on screen and against the server           |

### Frontend

| Requirement                                                          | Status | Where                                                                                         |
| -------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------- |
| HTML5, CSS3, Tailwind and React                                      | ✅     | React 19 + TypeScript, Tailwind CSS 4, semantic HTML                                          |
| Registration and login forms                                         | ✅     | `/register`, `/login`, with field-level validation                                            |
| Dashboard of all upcoming events                                     | ✅     | Discover page: event cards with photo, date, venue, price and seats left                      |
| Search and filter events                                             | ✅     | Search bar, category tabs, venue, date range and price filters, kept in the URL               |
| "Book" button with a ticket count, disabled when sold out or started | ✅     | Booking dialog with − / + stepper and exact total; button shows "Sold out" / "Booking closed" |
| "My Bookings" with "Cancel" on bookings that can still be cancelled  | ✅     | `/bookings`, with status filters and a confirmation dialog                                    |
| Admin forms to add, update and delete events and add seats           | ✅     | `/admin/events`: table, create/edit forms, add-seats dialog with preview, delete confirmation |

### Deliverables

| Deliverable                                                                         | Status                                                                                                                                      |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Public Git repository                                                               | ✅                                                                                                                                          |
| README: explanation, local setup (backend and frontend), screenshots, "My AI Usage" | ✅ (this file)                                                                                                                              |
| Test report                                                                         | ✅ [`reports/backend/TEST_REPORT.md`](reports/backend/TEST_REPORT.md), [`reports/frontend/TEST_REPORT.md`](reports/frontend/TEST_REPORT.md) |
| AI chat history in `prompts/`                                                       | ✅ [`prompts/`](prompts/)                                                                                                                   |
| AI co-author trailer on every AI-assisted commit                                    | ✅ `Co-authored-by: Claude <AI@users.noreply.github.com>`                                                                                   |
| Deployed live app (optional)                                                        | Not done                                                                                                                                    |

---

## Features

### Customer

- **Sign up and sign in**, with clear field errors; the session survives a refresh and ends on log out or after 1 hour
- **Discover:** upcoming events as cards with photo, category, date, venue, price ("Free" for free events) and seats left
- **Search and filters:** event name, category tabs, venue, date range and min/max price; invalid ranges are flagged; every filter is kept in the URL
- **Booking:** choose 1 to N tickets with a stepper, see the exact total, confirm; the button turns into "Sold out" or "Booking closed" as soon as that is true
- **My bookings:** every booking with its reference, tickets, price paid, total, booking time and status; filter by status; cancel (with confirmation) until the event starts

### Admin

- **Event management:** searchable table with code, category, venue, start, price, seats and status
- **Create and edit** events with validation matching the API; duplicate codes are shown on the field
- **Add seats** with a live preview of the new total; **delete** with confirmation (refused while bookings exist)
- Admin pages are refused to customers, in the browser and on the server

### Platform

- **Inventory correctness:** one conditional SQL update per booking, transactions for booking, cancellation and deletion, and database CHECK constraints as the last line of defence
- **Security:** JWT on every route by default, role guard, bcrypt, rate-limited login and registration, strict validation, Helmet headers, CORS, strict Content-Security-Policy in Nginx
- **Exact money:** `numeric` in PostgreSQL and `Decimal` in code, never floating point
- **Responsive and accessible:** from 360 px phones to desktop; keyboard and screen-reader friendly (Lighthouse accessibility 100)
- **One-command stack:** Docker Compose with health checks; GitHub Actions runs every test on every push

---

## Tech stack

| Layer             | Technology                                                                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Backend           | Node.js 24, TypeScript 5.9 (`strict`), NestJS 11, Prisma 6.19, PostgreSQL 16                                                                                 |
| Auth and security | JWT (`@nestjs/jwt`), bcrypt, `@nestjs/throttler`, Helmet, class-validator                                                                                    |
| Frontend          | React 19, TypeScript (`strict`), Vite 8, Tailwind CSS 4, React Router, TanStack Query, Zustand, React Hook Form + Zod, Axios, Radix UI, Sonner, Lucide icons |
| Testing           | Jest 30 + Supertest against real PostgreSQL (backend); Vitest + React Testing Library + MSW (frontend); Playwright (end-to-end, full stack)                  |
| Delivery          | Docker (multi-stage), Docker Compose, Nginx, GitHub Actions                                                                                                  |
| API docs          | Swagger / OpenAPI at `/api/docs`                                                                                                                             |

---

## Project structure

```text
event-ticket-booking/
├── backend/                 NestJS API (see Architecture)
│   ├── prisma/              schema, migrations (incl. CHECK constraints), seed
│   ├── src/                 auth, users, events, bookings, health, common, config
│   └── test/                HTTP + PostgreSQL integration and concurrency tests
├── frontend/                VenuePass (React + Tailwind SPA)
│   ├── src/                 app, features (auth, events, bookings, admin), lib, components
│   ├── e2e/                 Playwright end-to-end journey
│   └── Dockerfile           builds the SPA into the Nginx image
├── infrastructure/          Nginx config and an end-to-end smoke test
├── docs/                    API contract, frontend notes, screenshots
├── reports/                 generated backend and frontend test reports
├── prompts/                 AI chat history
├── scripts/                 session export helper
├── .github/workflows/       backend and frontend CI
└── docker-compose.yml       PostgreSQL + migrations + API + Nginx
```

---

## Running locally

Prerequisites: **Node.js ≥ 22** (developed on 24) and either **Docker** or **PostgreSQL 16**.

### Option A: Docker Compose (everything)

```bash
cp .env.example .env        # optional; defaults work for local use
docker compose up -d --build --wait
docker compose run --rm migrate npx prisma db seed   # optional sample data
# App http://localhost:8088 · API http://localhost:8088/api · Swagger http://localhost:8088/api/docs
docker compose down         # stop (add -v to also delete the database volume)
```

Nginx (`infrastructure/nginx/`, image built from `frontend/Dockerfile`) is the only HTTP entry
point (`127.0.0.1:8088`): it serves the compiled SPA and proxies `/api`. The API has no
host port and trusts exactly one proxy hop (`TRUST_PROXY=1`). The `migrate` service runs
`prisma migrate deploy` once the database is healthy, and the API starts only after it succeeds.
PostgreSQL is published on loopback port **5433** (avoids a local PostgreSQL on 5432), and a
`ticketing_test` database is created for the test suite. With the stack running and seeded,
`node infrastructure/smoke-test.mjs` checks every endpoint through Nginx.

### Option B: without Docker

**1. Database.** Create a user and two databases in a local PostgreSQL 16:

```bash
psql postgres -c "CREATE USER ticketing WITH PASSWORD 'ticketing' CREATEDB;"
psql postgres -c "CREATE DATABASE ticketing OWNER ticketing;"
psql postgres -c "CREATE DATABASE ticketing_test OWNER ticketing;"
```

**2. Backend** (terminal 1):

```bash
cd backend
cp .env.example .env              # defaults point at localhost:5432 with the user above
npm ci
npx prisma migrate deploy         # create the schema
npm run db:seed                   # optional development data
npm run start:dev                 # http://localhost:3000/api
```

**3. Frontend** (terminal 2):

```bash
cd frontend
npm ci
VITE_DEV_API_PROXY=http://localhost:3000 npm run dev   # http://localhost:5173
```

The dev server proxies `/api` to `VITE_DEV_API_PROXY` (default `http://localhost:8088`, the
Docker stack). Frontend environment variables are public by design; none hold secrets.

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

---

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

More detail: [`docs/FRONTEND.md`](docs/FRONTEND.md).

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

---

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

---

## Testing and test reports

**327 automated tests, all passing**: 207 backend, 113 frontend unit/component and a 7-section
Playwright journey (78 checked steps) through the real stack.

### Backend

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

| Suite                           | Tests   | Result         |
| ------------------------------- | ------- | -------------- |
| Unit                            | 51      | passed         |
| Integration (HTTP + PostgreSQL) | 150     | passed         |
| Concurrency                     | 6       | passed         |
| **Total**                       | **207** | **all passed** |

Coverage of `src/` (excluding DTOs, modules and `main.ts`): **99.3 % statements, 84.4 % branches,
100 % functions, 99.6 % lines**. Most uncovered branches are TypeScript decorator-metadata
helpers in controllers.

### Frontend

```bash
cd frontend
npm test                    # Vitest + React Testing Library (MSW mocks HTTP at the network boundary)
npm run test:cov            # with coverage
npm run test:e2e            # Playwright journey against the running stack (http://localhost:8088)
npm run test:report         # unit + e2e + reports/frontend/TEST_REPORT.md
npm run lint && npm run format:check && npm run typecheck
```

- **113 unit and component tests** in 12 files, all passed. Coverage: **90.5 % statements,
  81.1 % branches, 92.4 % functions, 92.6 % lines**.
- **Playwright journey** ([`frontend/e2e/app-journey.spec.ts`](frontend/e2e/app-journey.spec.ts)):
  one browser session, in the order a person uses the app, against Nginx + API + PostgreSQL with
  nothing mocked:
  1. Authentication: redirects, register validation, sign-up, session on refresh, log out, wrong password, log in
  2. Customer tabs, account menu and event cards
  3. Search bar and every filter
  4. Booking: ticket-count rules, exact total, sold out, a seat race, booking closing at the start time
  5. My bookings and cancellation, including the owner-only and before-start rules
  6. Admin: access control, validation, unique codes, add, update, add seats, delete
  7. Phone layout

  Watch it in a slowed-down browser: `cd frontend && PW_SLOWMO=1000 npx playwright test --headed --workers=1`.
  Details: [`frontend/e2e/README.md`](frontend/e2e/README.md).

### Test reports

Both reports are generated from real runs, never written by hand:
[`reports/backend/TEST_REPORT.md`](reports/backend/TEST_REPORT.md) and
[`reports/frontend/TEST_REPORT.md`](reports/frontend/TEST_REPORT.md) (lists every Playwright step).

### TDD

The commit history follows Red → Green → Refactor: each `test:` commit was run and failed for the
expected reason before the matching `feat:` / `fix:` commit made it pass. The concurrency suite was
added after the implementation as verification, and its commit message says so.

---

## CI

Both workflows run on pushes to `main` and on pull requests that touch their part of the
repository (and can be started by hand), and both are green.

[`.github/workflows/backend-ci.yml`](.github/workflows/backend-ci.yml):

1. `npm ci`, `prisma validate` and `prisma generate`
2. migrations applied to a fresh PostgreSQL 16 service, plus a drift check (`migrate diff --exit-code`)
3. ESLint, Prettier check, `tsc --noEmit`
4. unit, integration and concurrency tests with coverage and JUnit output (uploaded as artifacts)
5. production build
6. a second job that validates `docker-compose.yml` and the Nginx configuration, builds and starts
   the whole stack (waiting for health checks), seeds it and runs `infrastructure/smoke-test.mjs`
   through Nginx

[`.github/workflows/frontend-ci.yml`](.github/workflows/frontend-ci.yml):

1. ESLint, Prettier check, type-check, tests with coverage and the production build
2. builds the Nginx + SPA image, runs `nginx -t` inside it and validates `docker-compose.yml`
3. starts the whole stack, seeds it and runs the Playwright journey, uploading the report and traces

---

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

---

## Screenshots

Taken from the running app with the seed data. All of them are in [`docs/screenshots/`](docs/screenshots/).

|                                                                      |                                                                |
| -------------------------------------------------------------------- | -------------------------------------------------------------- |
| ![Sign in](docs/screenshots/01-login-1440.png)                       | ![Upcoming events](docs/screenshots/02-discover-1440.png)      |
| Sign in                                                              | Upcoming events                                                |
| ![Filters](docs/screenshots/03-filters-1440.png)                     | ![Booking dialog](docs/screenshots/04-booking-dialog-1440.png) |
| Search and filters (kept in the URL)                                 | Booking with an exact total                                    |
| ![Booking confirmed](docs/screenshots/05-booking-confirmed-1440.png) | ![My bookings](docs/screenshots/06-my-bookings-1440.png)       |
| Booking confirmed                                                    | My bookings                                                    |
| ![Cancel booking](docs/screenshots/07-cancel-confirm-1440.png)       | ![Event management](docs/screenshots/08-admin-events-1440.png) |
| Cancelling a booking                                                 | Admin: event management                                        |
| ![Create validation](docs/screenshots/09-create-validation-1440.png) | ![Edit event](docs/screenshots/10-edit-dialog-1440.png)        |
| Admin: field-level validation                                        | Admin: editing an event                                        |
| ![Mobile discover](docs/screenshots/12-discover-390.png)             | ![Mobile admin](docs/screenshots/12-admin-390.png)             |
| Phone (390 px)                                                       | Admin on a phone (390 px)                                      |

---

## My AI Usage

### Tools used

| Tool                                                                                                | Used for                                                                                                                                                                                                                                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ChatGPT**                                                                                         | Requirements analysis and planning: turning the assessment into a detailed implementation brief (stack, folder layout, business-rule edge cases, test checklist, status codes, deletion and concurrency expectations).                                                                                                                                                              |
| **Claude Code** (Anthropic; Claude Sonnet 5.5 and Claude Opus 5.5 models, in the VS Code extension) | Implementation of the backend and the frontend. Working from that brief in my terminal, it inspected the environment, chose compatible package versions, wrote the failing tests and then the implementation for each feature, ran the tests, lint and builds, fixed errors, wrote the Docker/CI configuration, the Playwright journey and the documentation, and made the commits. |

### How AI was used

- **Requirements and architecture:** ChatGPT helped me break the assessment down into rules and
  edge cases. Claude Code made the concrete technical choices (e.g. staying on NestJS 11 because
  Nest 12 is ESM-only; conditional `UPDATE` statements for inventory) and explained them in commit
  messages and this README.
- **Tests first:** Claude Code wrote each failing test, ran it to show the expected failure,
  committed it, then implemented the code. It also designed the failure-injection helper (proves
  rollback) and the concurrency tests, and ran a deliberate "naive implementation" experiment to
  show those tests catch overbooking.
- **Frontend:** Claude Code built VenuePass against the documented API contract (no invented
  endpoints or fields), with component tests for each feature and a Playwright journey that checks
  every frontend requirement and business rule in a real browser.
- **Review in the browser:** I used the running app and asked for changes where it did not look or
  behave right (for example real event photos on the cards, dropdowns for venue and price,
  misaligned booking cards and a duplicated "My bookings" menu item); each fix was test-first where
  a test could express it.
- **Debugging:** e.g. body-parser errors reported as 500, a Content-Security-Policy violation from
  Zod's eval probe, a table overflowing on Linux CI, flaky clicks under parallel browser runs, and
  an npm audit investigation.
- **Every commit** made with AI help carries a `Co-authored-by` trailer.

### How the output was verified

Everything was run, not assumed: 207 backend tests against real PostgreSQL, 113 frontend tests,
the Playwright journey in a visible browser and headless, lint, format check, type-check,
production builds, migrations on a fresh database, schema drift check, seed idempotency, the full
Docker stack (health checks, smoke test of every endpoint through Nginx, restart and persistence)
and Lighthouse. GitHub Actions runs all of it on every push.

### Reflection

> **TODO (author):** write your personal reflection here: what AI sped up, where you disagreed with or
> corrected it, what you learned, and what you would do differently. This must be in your own words.

### Human review still required

> **TODO (author):** before submission, personally review and be ready to explain at least: the booking
> and cancellation transactions (`backend/src/bookings/bookings.service.ts`), the deletion race
> (`backend/src/events/events.service.ts`), the guards (`backend/src/auth/guards/`), the migration's
> CHECK constraints, the test helpers in `backend/test/support/`, and the frontend's auth store and
> booking dialog. Do not tick this off until you have done so.

### Chat history

All AI sessions for this assessment are in [`prompts/`](prompts/), as described in
[`prompts/README.md`](prompts/README.md).
