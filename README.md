# VenuePass: Event Ticket Booking System

A full-stack ticket booking app built test-first for **Incubyte's TDD kata**. Customers find
upcoming events, book tickets and cancel bookings; admins create, update and delete events and
add seats. A **NestJS + PostgreSQL** API guarantees that seats are never oversold, even under
concurrent requests, and **VenuePass**, a **React + Tailwind** single-page app, puts it all in the
browser.

<p align="center">
  <a href="https://venuepass-tickets.vercel.app"><img alt="Open the live app" src="https://img.shields.io/badge/%F0%9F%9A%80_Live_app-venuepass--tickets.vercel.app-0F766E?style=for-the-badge"></a>
  &nbsp;
  <a href="https://drive.google.com/file/d/1OpbWWs3-xP81xZA72vcT8-fMWatCyEzG/view?usp=sharing"><img alt="Watch the demo video" src="https://img.shields.io/badge/%E2%96%B6%EF%B8%8F_Demo_video-Watch_on_Google_Drive-DC2626?style=for-the-badge"></a>
</p>

> [!TIP]
> **🚀 Live app:** **https://venuepass-tickets.vercel.app**<br>
> **▶️ Demo video:** **[Watch the screen recording on Google Drive](https://drive.google.com/file/d/1OpbWWs3-xP81xZA72vcT8-fMWatCyEzG/view?usp=sharing)**<br>
> **Demo logins** ([all accounts](#demo-accounts)):<br>
> 👤 **Customer:** `asha@ticketing.local` / `Customer@12345` (already has bookings)<br>
> 🛠️ **Admin:** `admin@ticketing.local` / `Admin@12345`

[![Backend CI](https://github.com/dewangshree/event-ticket-booking/actions/workflows/backend-ci.yml/badge.svg)](https://github.com/dewangshree/event-ticket-booking/actions/workflows/backend-ci.yml)
[![Frontend CI](https://github.com/dewangshree/event-ticket-booking/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/dewangshree/event-ticket-booking/actions/workflows/frontend-ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-24-5FA04E?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Tests](https://img.shields.io/badge/tests-329_passing-brightgreen)

|                                  |                                                                                                                                                                                         |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Source**                       | https://github.com/dewangshree/event-ticket-booking                                                                                                                                     |
| **Live app**                     | **https://venuepass-tickets.vercel.app** (API health: [/api/health](https://venuepass-tickets.vercel.app/api/health), docs: [/api/docs](https://venuepass-tickets.vercel.app/api/docs)) |
| **Demo video**                   | **[Watch on Google Drive](https://drive.google.com/file/d/1OpbWWs3-xP81xZA72vcT8-fMWatCyEzG/view?usp=sharing)**                                                                         |
| **App / API / API docs (local)** | http://localhost:8088 · http://localhost:8088/api · http://localhost:8088/api/docs (Swagger)                                                                                            |
| **Test reports**                 | Backend: [`reports/backend/TEST_REPORT.md`](reports/backend/TEST_REPORT.md) · Frontend: [`reports/frontend/TEST_REPORT.md`](reports/frontend/TEST_REPORT.md)                            |
| **API contract**                 | [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md)                                                                                                                                          |
| **Frontend notes**               | [`docs/FRONTEND.md`](docs/FRONTEND.md)                                                                                                                                                  |
| **AI chat history**              | [`prompts/`](prompts/)                                                                                                                                                                  |

---

## Contents

1. [Quick start](#quick-start)
2. [Demo accounts](#demo-accounts)
3. [Requirements coverage](#requirements-coverage)
4. [Features](#features)
5. [Tech stack](#tech-stack)
6. [Project structure](#project-structure)
7. [Running locally](#running-locally)
8. [How it works](#how-it-works)
9. [Testing and test reports](#testing-and-test-reports)
10. [CI](#ci)
11. [Assumptions and known limitations](#assumptions-and-known-limitations)
12. [Screenshots](#screenshots)
13. [My AI Usage](#my-ai-usage)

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
| Deployed live app (optional)                                                        | ✅ https://venuepass-tickets.vercel.app                                                                                                     |

---

## Features

### Customer

- **Sign up and sign in**, with clear field errors; the session survives a refresh and ends on log out or after 1 hour
- **Discover:** upcoming events as cards with photo, category, date, venue, price ("Free" for free events) and seats left
- **Search and filters:** event name, category tabs, venue, date range and min/max price; invalid ranges are flagged; every filter is kept in the URL
- **Booking:** choose 1 to N tickets with a stepper, see the exact total, confirm; the button turns into "Sold out" or "Booking closed" as soon as that is true
- **My bookings:** every booking with its reference, tickets, price paid, total, booking time and status; filter by status; cancel (with confirmation) until the event starts
- **Near-realtime:** seat counts, My bookings and the admin table update on their own within about 5 s when something changes in another browser, and immediately when you switch back to the window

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
| Backend           | **Node.js 24** + **TypeScript 5.9** (`strict`), **NestJS 11**, Prisma 6.19, **PostgreSQL 16**                                                                |
| Auth and security | JWT (`@nestjs/jwt`), bcrypt, `@nestjs/throttler`, Helmet, class-validator                                                                                    |
| Frontend          | React 19, TypeScript (`strict`), Vite 8, Tailwind CSS 4, React Router, TanStack Query, Zustand, React Hook Form + Zod, Axios, Radix UI, Sonner, Lucide icons |
| Testing           | Jest 30 + Supertest against real PostgreSQL (backend); Vitest + React Testing Library + MSW (frontend); Playwright (end-to-end, full stack)                  |
| Delivery          | Docker (multi-stage), Docker Compose, Nginx, GitHub Actions; live on Vercel with a Neon PostgreSQL database                                                  |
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
├── docs/                    technical design, API contract, frontend notes, screenshots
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

Nginx is the only entry point (`127.0.0.1:8088`): it serves the built frontend and proxies
`/api`. Migrations run automatically before the API starts. PostgreSQL is on loopback port
**5433**. With the stack seeded, `node infrastructure/smoke-test.mjs` checks every endpoint.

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

## How it works

- **No overselling, even under load.** A booking deducts seats with one conditional SQL
  `UPDATE ... WHERE available_seats >= tickets AND starts_at > now`, inside a transaction with the
  booking insert. Tests fire 20 parallel bookings at 5 seats and exactly 5 succeed.
- **Cancel returns seats exactly once.** The status flips with a compare-and-set
  (`WHERE status = 'CONFIRMED'`) in the same transaction as the seat return.
- **The database is the last line of defence.** CHECK constraints forbid negative seats, a
  total that is not `unit_price × tickets`, and inconsistent cancellation data.
- **Secure by default.** Every route needs a JWT unless marked public; admin routes check the
  role from the database, not from the token; prices never come from the client.
- **Near-realtime without WebSockets.** Visible lists poll every 5 s while the tab is in the
  foreground and refetch on window focus, so changes from other browsers appear without a page
  refresh. Vercel functions cannot hold long-lived connections, so polling is used instead of
  push; the server stays the source of truth for every booking.
- **Exact money.** `numeric` in PostgreSQL and `Decimal` in code; the price is copied into the
  booking, so later price changes never alter it.
- **Frontend state is simple.** Server data in TanStack Query, filters in the URL, only the
  session in Zustand; bookings are never retried automatically.

Full details (architecture, database, every rule, decisions, API, environment variables, CI,
assumptions and limitations): **[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)**.

---

## Testing and test reports

**329 automated tests, all passing**: 207 backend, 115 frontend unit/component and a 7-section
Playwright journey (78 checked steps) through the real stack.

### Backend

```bash
cd backend
npm test                    # unit tests (no database needed)
npm run test:integration    # HTTP + PostgreSQL integration and concurrency tests
npm run test:report         # everything with coverage + reports/backend/TEST_REPORT.md
```

**207 tests** (51 unit, 150 integration, 6 concurrency), all passed, against a real PostgreSQL
`*_test` database. Coverage: **99.3 % statements, 84.4 % branches, 100 % functions, 99.6 % lines**.

### Frontend

```bash
cd frontend
npm test                    # Vitest + React Testing Library (MSW mocks HTTP at the network boundary)
npm run test:cov            # with coverage
npm run test:e2e            # Playwright journey against the running stack (http://localhost:8088)
npm run test:report         # unit + e2e + reports/frontend/TEST_REPORT.md
npm run lint && npm run format:check && npm run typecheck
```

- **115 unit and component tests** in 13 files, all passed. Coverage: **90.6 % statements,
  81.1 % branches, 92.5 % functions, 92.6 % lines**.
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

GitHub Actions runs on every push: the backend workflow (lint, type-check, migrations and drift
check, all 207 tests against PostgreSQL, build, full-stack smoke test) and the frontend workflow
(lint, type-check, tests with coverage, build, Nginx image check, Playwright journey against the
whole stack). Both are green. Details in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#ci).

## Assumptions and known limitations

- "Upcoming" means the start time is in the future; started events are neither listed nor bookable.
- Admins may book tickets but may not cancel other users' bookings; payments and refunds are out of scope.
- Events are deleted logically and only when they have no confirmed bookings.
- Tokens last 1 hour and cannot be revoked early; rate limiting is per API instance.
- The live demo runs on free plans (a Vercel Function and a Neon database in Singapore); the first request after a quiet period can take a few seconds.

The full lists are in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#assumptions-and-clarifications).

---

## Screenshots

Taken from the running app with the seed data. All of them are in [`docs/screenshots/`](docs/screenshots/).

|                                                                    |                                                        |
| ------------------------------------------------------------------ | ------------------------------------------------------ |
| ![Sign in](docs/screenshots/sign-in.png)                           | ![Upcoming events](docs/screenshots/discover.png)      |
| Sign in                                                            | Upcoming events                                        |
| ![Filters](docs/screenshots/discover-filters.png)                  | ![Booking dialog](docs/screenshots/booking-dialog.png) |
| Search and filters (kept in the URL)                               | Booking with an exact total                            |
| ![Booking confirmed](docs/screenshots/booking-confirmed.png)       | ![My bookings](docs/screenshots/my-bookings.png)       |
| Booking confirmed                                                  | My bookings                                            |
| ![Cancel booking](docs/screenshots/cancel-booking.png)             | ![Event management](docs/screenshots/admin-events.png) |
| Cancelling a booking                                               | Admin: event management                                |
| ![Create validation](docs/screenshots/admin-create-validation.png) | ![Edit event](docs/screenshots/admin-edit-event.png)   |
| Admin: field-level validation                                      | Admin: editing an event                                |
| ![Mobile discover](docs/screenshots/phone-discover.png)            | ![Mobile admin](docs/screenshots/phone-admin.png)      |
| Phone (390 px)                                                     | Admin on a phone (390 px)                              |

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

Everything was run, not assumed: 207 backend tests against real PostgreSQL, 115 frontend tests,
the Playwright journey in a visible browser and headless, lint, format check, type-check,
production builds, migrations on a fresh database, schema drift check, seed idempotency, the full
Docker stack (health checks, smoke test of every endpoint through Nginx, restart and persistence)
and Lighthouse. GitHub Actions runs all of it on every push.

### Reflection

_Drafted with Claude Code from what actually happened in the recorded sessions (see
[`prompts/`](prompts/)), not invented._

- **AI made the build fast; testing it in the browser kept it honest.** Most code, tests and docs
  were generated quickly, but several real problems were found only by using the running app:
  misaligned booking cards, a duplicated "My bookings" menu item, and, after deployment, a
  "Request validation failed" error on the live site and bookings that did not update across
  two browsers. Each became a test (where a test could express it) and then a fix.
- **AI was confidently wrong more than once.** Its first theory for a CI failure (stale form
  state) was wrong: the test written for it passed on the old code, so it was dropped and the real
  cause (a TanStack Query race) was found and tested first. Its first fix for the live-site error
  did not work either; checking the production logs instead of trusting the fix found the second
  cause.
- **TDD had to be enforced, not assumed.** When some CSS and CI fixes turned out not to be
  test-first, regression tests were added afterwards and the gap is stated openly in this README
  rather than hidden.
- **Guardrails mattered.** Secrets were kept out of Git and the frontend, personal data was
  redacted from the chat history before the repository went public, and production data changes
  (seeding the live database) were only made after explicit approval.
- **What I would do differently:** decide on deployment earlier, so platform-specific issues
  surface before the last day, and write the browser-level checks for layout and multi-browser
  behaviour from the start instead of after a bug.

### Code worth reading first

The parts with the most important logic: the booking and cancellation transactions
(`backend/src/bookings/bookings.service.ts`), the deletion race
(`backend/src/events/events.service.ts`), the guards (`backend/src/auth/guards/`), the
migration's CHECK constraints, the test helpers in `backend/test/support/`, and the frontend's
auth store and booking dialog.

### Chat history

The Claude Code sessions are in [`prompts/`](prompts/), as described in
[`prompts/README.md`](prompts/README.md). ChatGPT was used in a company workspace where sharing and
exporting are disabled, so those conversations could not be exported; the planning briefs it
produced were pasted into Claude Code unchanged and are in that transcript (the prompts README
lists where).
