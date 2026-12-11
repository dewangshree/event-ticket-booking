import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against a real stack (Nginx + SPA + API + PostgreSQL), never against mocks.
 * Start it first with `docker compose up --build --wait` and seed it; see e2e/README.md.
 */
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:8088';
const isCI = Boolean(process.env.CI);
/** PW_SLOWMO (ms between actions) is for watching a headed run; it needs longer timeouts. */
const slowMo = Number(process.env.PW_SLOWMO ?? 0);

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/support/global-setup.ts',
  fullyParallel: true,
  forbidOnly: isCI,
  // Retries would hide flakiness; a failing test must be fixed, not retried.
  retries: 0,
  workers: isCI ? 2 : 4,
  timeout: slowMo ? 600_000 : 45_000,
  expect: { timeout: slowMo ? 30_000 : 10_000 },
  reporter: isCI
    ? [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/e2e-junit.xml' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
    // The app honours prefers-reduced-motion, so dialogs open without animation and tests never
    // wait on transitions. Motion itself is not under test here.
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Set PW_CHANNEL=chrome to use an installed Google Chrome instead of Playwright's Chromium.
    channel: process.env.PW_CHANNEL,
    // PW_SLOWMO=400 with --headed slows every action down, to watch a run.
    launchOptions: { slowMo },
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
});
