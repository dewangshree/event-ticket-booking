# End-to-end tests: the kata's requirements (Playwright)

These tests check, through the UI, the frontend requirements and the business rules the
assessment states. They drive the built
SPA through Nginx against the real API and PostgreSQL, with nothing mocked.

| Spec                        | Requirement                                                                                                                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `unique-event-code.spec.ts` | adding or updating an event with a code that already exists is rejected with a clear error                                                                                  |
| `ticket-count.spec.ts`      | tickets must be a whole number of at least 1 and not more than the seats available; invalid requests are rejected and seats do not change; sold-out events cannot be booked |
| `no-past-events.spec.ts`    | an event that has started cannot be booked                                                                                                                                  |
| `booking-record.spec.ts`    | a booking records its event, tickets, total (price at booking × tickets), booking time and status, keeps its price, and belongs to its user                                 |
| `cancellation.spec.ts`      | cancelling marks the booking cancelled and returns its seats, cannot be repeated, and is not possible after the event starts                                                |

Layout, accessibility and general UI flows are covered by the Vitest component tests in `src/`.

```bash
# from the repository root
docker compose up -d --build --wait
docker compose run --rm migrate npx prisma db seed   # provides the admin account

cd frontend
npx playwright install chromium   # once
npm run test:e2e                  # report: npm run test:e2e:report

# watch the frontend walkthrough in a visible, slowed-down browser
PW_SLOWMO=400 npx playwright test frontend-requirements --headed --workers=1
```

| Variable                                | Default                  | Purpose                                         |
| --------------------------------------- | ------------------------ | ----------------------------------------------- |
| `E2E_BASE_URL`                          | `http://localhost:8088`  | where the stack is served                       |
| `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD` | seed admin               | admin account used by the tests                 |
| `PW_CHANNEL`                            | unset (bundled Chromium) | e.g. `chrome` to use an installed Google Chrome |

- `support/global-setup.ts` signs the admin in and registers two fresh customers through the API,
  so the ownership rules can be checked. It passes the tokens to the workers in environment
  variables. The auth endpoints allow 10 requests a minute per IP, so wait about a minute between
  full runs.
- Every test creates its own uniquely named events through the API, so tests run in parallel and
  do not depend on the seed events or on each other.
- The two "event has started" tests create an event a few seconds in the future, because the API
  only accepts future events, then wait in real time for it to start.
