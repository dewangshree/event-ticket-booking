# End-to-end tests (Playwright)

The suite drives the built SPA through Nginx against the real API and PostgreSQL. Nothing is mocked.

```bash
# from the repository root
docker compose up -d --build --wait
docker compose run --rm migrate npx prisma db seed   # provides the admin account

cd frontend
npx playwright install chromium   # once
npm run test:e2e                  # report: npm run test:e2e:report
```

| Variable                                | Default                  | Purpose                                         |
| --------------------------------------- | ------------------------ | ----------------------------------------------- |
| `E2E_BASE_URL`                          | `http://localhost:8088`  | where the stack is served                       |
| `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD` | seed admin               | admin account used by the tests                 |
| `PW_CHANNEL`                            | unset (bundled Chromium) | e.g. `chrome` to use an installed Google Chrome |

- `support/global-setup.ts` signs the admin in and registers one fresh customer through the API.
  It passes the tokens to the workers in environment variables. The auth endpoints allow 10
  requests a minute per IP, so signing in per test would be throttled. For the same reason, wait
  about a minute between full runs.
- Tests start signed in by seeding `sessionStorage`, the same storage the app uses.
- Every test creates its own uniquely named events through the API, so tests run in parallel and
  do not depend on the seed events or on each other.
