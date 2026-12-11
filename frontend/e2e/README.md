# End-to-end test: one journey through VenuePass (Playwright)

`app-journey.spec.ts` uses the app the way a person would, in one browser window, in order. It
runs the built SPA through Nginx against the real API and PostgreSQL, with nothing mocked.

| Section                         | What it checks                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Authentication               | signed-out visitors are sent to sign-in; register form validation (empty, passwords differ); sign-up; session survives a reload; log out; wrong password refused; log in                                                                                                                                                                                                                                                               |
| 2. Customer: tabs and dashboard | Discover / My bookings tabs (no admin tabs), account menu, empty My bookings, logo link; event card with photo, category, date, venue, price, seats left; "Free" price                                                                                                                                                                                                                                                                 |
| 3. Customer: search and filters | search bar (match, no match), venue dropdown, every category tab, date range (end-before-start error), filter chips, price dropdowns (invalid options disabled, "Free only"), filters kept on reload, Clear all                                                                                                                                                                                                                        |
| 4. Customer: booking            | sold out disabled; ticket count 0 / 1.5 / above the seats left rejected in the form and by the server (400 / 409, seats unchanged); booking a sold-out or started event directly refused (409); + and − buttons; exact total; seats go down; free booking; server refuses when another customer took the seats; event that starts while the dialog is open → "Booking has closed"; card switches to "Booking closed" at the start time |
| 5. Customer: My bookings        | booking record (status, tickets, price each, total, booking time); price kept after the admin changes it; only the owner may cancel (another customer and the admin get 403); no cancel after the event started (button gone, server 409); cancel with confirmation; no second cancel (button gone, server 409); status filters; seats returned; another customer cannot see these bookings                                            |
| 6. Admin                        | customer refused on the admin page; admin sign-in; admin tabs; table search; New event validation; duplicate event code refused on create and on update; add event; Save disabled until a change; update price; add seats with preview; delete with confirmation                                                                                                                                                                       |
| 7. Phone layout                 | menu replaces the tabs; Discover, My bookings and the admin page fit a 390 px screen                                                                                                                                                                                                                                                                                                                                                   |

```bash
# from the repository root
docker compose up -d --build --wait
docker compose run --rm migrate npx prisma db seed   # provides the admin account

cd frontend
npx playwright install chromium   # once
npm run test:e2e                  # report: npm run test:e2e:report

# watch it in a visible, slowed-down browser
PW_SLOWMO=1000 npx playwright test --headed --workers=1
```

| Variable                                | Default                  | Purpose                                         |
| --------------------------------------- | ------------------------ | ----------------------------------------------- |
| `E2E_BASE_URL`                          | `http://localhost:8088`  | where the stack is served                       |
| `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD` | seed admin               | admin account used by the tests                 |
| `PW_CHANNEL`                            | unset (bundled Chromium) | e.g. `chrome` to use an installed Google Chrome |
| `PW_SLOWMO`                             | `0`                      | milliseconds between actions, for watching      |

- `support/global-setup.ts` signs the admin in and registers two other customers through the API, so
  ownership and seat races can be checked. Tokens go to the test in environment variables. The
  auth endpoints allow 10 requests a minute per IP, so wait about a minute between full runs.
- The journey creates its own uniquely named events through the API and deletes them at the end.
- Two events are created to start a few seconds later, because the API only accepts future
  events; the test then waits in real time for them to start.
