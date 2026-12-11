import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test';
import { apiContext } from './api';

type Role = 'admin' | 'customer' | 'other';

/** Same key the app uses (src/stores/auth-store.ts). */
const SESSION_STORAGE_KEY = 'venuepass.session';

function tokenFor(role: Role): string {
  const token = {
    admin: process.env.E2E_ADMIN_TOKEN,
    customer: process.env.E2E_CUSTOMER_TOKEN,
    other: process.env.E2E_OTHER_TOKEN,
  }[role];
  if (!token) throw new Error(`No ${role} token: global setup did not run`);
  return token;
}

/**
 * Starts the tab with a stored session, exactly as if the user had signed in earlier in it.
 * The marker makes this happen once per tab, so logging out is not undone by the next load.
 */
export async function startSignedIn(page: Page, role: Role) {
  await page.addInitScript(
    ([key, token]) => {
      if (sessionStorage.getItem('e2e.seeded')) return;
      sessionStorage.setItem('e2e.seeded', '1');
      sessionStorage.setItem(key, token);
    },
    [SESSION_STORAGE_KEY, tokenFor(role)] as const,
  );
}

interface Fixtures {
  signedInAs: Role | null;
  adminApi: APIRequestContext;
  customerApi: APIRequestContext;
  otherApi: APIRequestContext;
}

export const test = base.extend<Fixtures>({
  signedInAs: [null, { option: true }],
  page: async ({ page, signedInAs }, use) => {
    if (signedInAs) await startSignedIn(page, signedInAs);
    await use(page);
    // When watching a slowed-down headed run, hold the final screen for a moment.
    if (Number(process.env.PW_SLOWMO ?? 0) > 0) await page.waitForTimeout(2_000);
  },
  adminApi: async ({}, use) => {
    const api = await apiContext(tokenFor('admin'));
    await use(api);
    await api.dispose();
  },
  customerApi: async ({}, use) => {
    const api = await apiContext(tokenFor('customer'));
    await use(api);
    await api.dispose();
  },
  otherApi: async ({}, use) => {
    const api = await apiContext(tokenFor('other'));
    await use(api);
    await api.dispose();
  },
});

export { expect };

/** Opens My bookings and returns the booking card for an event. */
export async function openMyBooking(page: Page, eventName: string) {
  await page.goto('/bookings');
  await expect(page.getByRole('heading', { level: 1, name: 'My bookings' })).toBeVisible();
  return page.getByRole('article', { name: eventName });
}

/** Opens discovery filtered to one event name, so other events (and pagination) cannot interfere. */
export async function openDiscoverFor(page: Page, name: string) {
  await page.goto(`/?name=${encodeURIComponent(name)}`);
  const card = page.getByRole('article', { name });
  await expect(card).toBeVisible();
  return card;
}
