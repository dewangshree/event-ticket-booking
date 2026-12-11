# VenuePass frontend: technical notes

React 19 + TypeScript (strict) SPA in [`frontend/`](../frontend). It talks only to the existing
API described in [`API_CONTRACT.md`](API_CONTRACT.md); no endpoint or field was invented.

## Running

```bash
# Whole stack (Nginx serves the SPA and proxies /api): http://localhost:8088
docker compose up --build
docker compose run --rm migrate npx prisma db seed   # optional sample data

# Frontend dev server with hot reload: http://localhost:5173, /api proxied to :8088
cd frontend && npm ci && npm run dev
```

Checks: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`,
`npm run test:cov`, `npm run build`.

## Structure

| Path                                        | Contents                                                                              |
| ------------------------------------------- | ------------------------------------------------------------------------------------- |
| `src/app`                                   | providers, router (lazy routes, guards, session restore), error and 404 pages         |
| `src/features/{auth,events,bookings,admin}` | API calls, Zod schemas, query hooks, components and pages for each feature            |
| `src/lib`                                   | Axios client, `ApiError` normalisation, query keys and client, money and date helpers |
| `src/components`                            | `ui` (shadcn/ui-style primitives on Radix), `shared` (form fields, states), `layout`  |
| `src/stores/auth-store.ts`                  | the only Zustand store: token, user, session status                                   |

## State

- **Server state** lives in TanStack Query, with a key factory (`lib/query/query-keys.ts`).
  Reads retry at most twice, and only on transient errors (network, timeout, 5xx). Mutations
  never retry automatically, because a retried booking could double-book.
- **Filters** live in the URL (`?q=&category=&venue=&from=&to=&minPrice=&maxPrice=&page=`), so
  refresh, back/forward and shared links keep them. Typing is debounced (300 ms). The URL is
  written only when the draft is valid. Superseded requests are cancelled through the
  `AbortSignal` TanStack Query passes to Axios.
- **Auth** is the only client state in Zustand. The query cache is cleared whenever the token
  changes, so one user's data is never shown to the next.
- **Near-realtime updates:** there is no push channel in the API (and Vercel functions cannot hold
  WebSocket connections), so the event list, the admin table and My bookings refetch every 5 s
  while the tab is visible and immediately when the window regains focus
  (`src/lib/query/live-refresh.ts`). A cancellation or booking made in another browser shows up
  within about 5 s without a page refresh. Every booking, cancellation or admin change also
  invalidates the affected queries.

## Booking correctness

- The total is computed with `decimal.js` (`lib/money.ts`); no floating-point arithmetic on money.
- There is no optimistic booking: the dialog shows confirmation only after the API returns `201`.
- If a booking request times out or loses the network, the outcome is unknown. The dialog says
  so and links to My bookings instead of offering a retry that could book twice.
- Server errors map to fields where they belong: `INSUFFICIENT_SEATS` goes to the quantity
  field, `EVENT_CODE_TAKEN` to the code field, and validation details go to their fields.

## Authentication and token storage

The API issues a 1-hour bearer JWT and has no refresh token or cookie endpoint. The token is kept
in `sessionStorage`: it survives a refresh but not closing the tab, and it is never readable by
other origins. Any XSS could still read it. That risk is reduced by a strict CSP (below), by
having no `dangerouslySetInnerHTML` and no third-party scripts. A cookie-based session would need
backend changes and is out of scope. On load, `SessionGate` checks the stored token with
`GET /auth/me` before rendering routes. Expired tokens are discarded locally. Any `401` on an
authenticated request signs the user out with a "session expired" message.

## Security headers

Nginx adds a CSP to every SPA response (`infrastructure/nginx/snippets/spa-security-headers.conf`):
`script-src 'self'`, with no `unsafe-eval` and no inline scripts. `style-src` allows
`'unsafe-inline'` because Radix positions popovers with inline styles. Two problems found in the
real browser were fixed in the app instead of by relaxing the policy:

- Vite inlined small fonts as `data:` URIs. Fonts are now always emitted as files.
- Zod 4 probes `new Function()` to decide whether to JIT-compile parsers. Zod now runs jitless
  (`lib/validation/zod.ts`), and an ESLint rule blocks importing `zod` directly.

`/api` responses keep the headers set by the API (helmet); Nginx does not add a second set.

## React features actually used

| Feature                      | Where                                                                                 | Why                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `lazy` + `Suspense`          | `app/router/routes.tsx`, `app-shell.tsx`                                              | each page is its own chunk; the shell stays visible while a page loads              |
| Route `errorElement`         | `routes.tsx`                                                                          | render errors show a recovery page, not a blank screen                              |
| `useReducer`                 | `features/events/hooks/use-filter-draft.ts`                                           | filter draft with a generation counter, so a stale debounced value is never applied |
| State adjusted during render | same file                                                                             | resyncs the draft when the URL changes (back/forward) without an extra effect pass  |
| `memo`                       | `event-card.tsx`, `booking-ticket.tsx`, `events-table.tsx`                            | the 5 s refetch does not re-render unchanged cards and rows                         |
| `useId`                      | form fields, cards, tickets                                                           | stable ids for `aria-labelledby` and `aria-describedby`                             |
| `useWatch` (React Hook Form) | `booking-dialog.tsx`, `add-seats-dialog.tsx`                                          | the live total and seat preview re-render only the part that changes                |
| Custom hooks                 | `use-debounced-value`, `use-document-title`, `use-event-results`, feature query hooks | keep pages thin                                                                     |

`useTransition`, `useDeferredValue`, `useOptimistic` and Server Components are **not** used.
Debouncing and `keepPreviousData` cover the cases where they would have applied, and optimistic
updates would conflict with the no-optimistic-booking rule.

## API limitations the UI works around

- There is no `GET /events/:id`. The booking dialog uses the event from the current list, which
  stays fresh through refetching. The server re-checks seats and start time on every booking.
- `GET /events` and `/events/search` return upcoming events only, so the admin table shows
  upcoming events. Past events cannot be listed or edited from the UI.
- My bookings filters by status on the client, within the current page, because the endpoint has
  no status filter.

## Testing

Vitest + React Testing Library, with MSW mocking the HTTP layer at the network boundary. Tests
render the real router and providers (`src/test/render.tsx`) and query by role and label.

Latest local run: **13 files, 115 tests, all passed**. Coverage (excluding `components/ui` and
`main.tsx`): **90.6 % statements, 81.1 % branches, 92.5 % functions, 92.6 % lines**.

The commit history pairs each `test(...)` commit, which failed when it was committed, with the
`feat(...)` or `fix(...)` commit that made it pass.

Full-stack behaviour was also checked in a real Chrome against the Docker stack, covering auth,
filters, booking and cancellation, admin workflows and layouts from 360 to 1440 px. These checks
found real defects, all fixed: fonts blocked by the CSP, Zod's eval probe, admin table overflow,
long names overflowing cards, and an account-menu name that hid the visible user name (WCAG 2.5.3).
**End-to-end (Playwright, [`frontend/e2e/`](../frontend/e2e)).** One ordered journey
(`app-journey.spec.ts`) in a single browser window against the real stack:

1. Authentication: redirect when signed out, register validation, sign-up, session on reload,
   log out, wrong password, log in
2. Customer tabs and dashboard: Discover / My bookings, account menu, event cards with photos
3. Search bar and every filter: name, venue, each category, date range, price, chips, Clear all
4. Booking: ticket count rules, exact total, seats going down, sold out, a seat race refused by the
   server, no booking once the event has started
5. My bookings: the booking record, price kept after a price change, cancel, no second cancel,
   no cancel after the start, status filters, seats returned, bookings private to their owner
6. Admin: customer refused, admin tabs, table search, form validation, unique event codes on create
   and update, add, update, add seats, delete
7. Phone layout: menu and no horizontal overflow

Latest local run: 7 of 7 sections passed, headless and headed.
`npm run test:e2e` runs the suite with the stack up; see
[`frontend/e2e/README.md`](../frontend/e2e/README.md). CI runs it on every push.

## Performance (measured)

Production build (`npm run build`), gzip sizes as reported by Vite:

| Chunk                                    | gzip    |
| ---------------------------------------- | ------- |
| `react` (react, react-dom, react-router) | 99.5 kB |
| app entry                                | 46.6 kB |
| Zod and form libraries                   | 36.8 kB |
| shared UI (Radix, React Hook Form)       | 35.0 kB |
| `query` (TanStack Query)                 | 10.4 kB |
| discover page                            | 7.1 kB  |
| CSS                                      | 8.8 kB  |

All JS chunks together come to about 269 kB gzip. The login page downloads 357 KiB including
fonts. Admin and booking pages load their own chunks on demand.

Lighthouse 13.8 on `/login`, from the local Docker stack (headless Chrome, single runs):

| Profile                            | Performance | Accessibility | Best practices | FCP   | LCP   | TBT        | CLS |
| ---------------------------------- | ----------- | ------------- | -------------- | ----- | ----- | ---------- | --- |
| Mobile (simulated 4× CPU slowdown) | 67–79       | 100           | 100            | 0.8 s | 0.8 s | 0.9–3.2 s  | 0   |
| Desktop                            | 93–98       | 100           | 100            | 0.2 s | 0.2 s | 110–220 ms | 0   |

Mobile total blocking time varied widely between runs, and most of it was "unattributable" main
thread time rather than app scripts. The clearest remaining saving is the roughly 126 KiB of
JavaScript loaded but unused on first paint. Splitting Zod and Radix out of the login route
would reduce it; this has not been done.
