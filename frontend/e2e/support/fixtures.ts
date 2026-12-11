import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test';
import { apiContext } from './api';

type Role = 'admin' | 'customer';

/** Same key the app uses (src/stores/auth-store.ts). */
const SESSION_STORAGE_KEY = 'venuepass.session';

function tokenFor(role: Role): string {
  const token = role === 'admin' ? process.env.E2E_ADMIN_TOKEN : process.env.E2E_CUSTOMER_TOKEN;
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
}

export const test = base.extend<Fixtures>({
  signedInAs: [null, { option: true }],
  page: async ({ page, signedInAs }, use) => {
    if (signedInAs) await startSignedIn(page, signedInAs);
    await use(page);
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
});

export { expect };

/** Opens discovery filtered to one event name, so other events (and pagination) cannot interfere. */
export async function openDiscoverFor(page: Page, name: string) {
  await page.goto(`/?name=${encodeURIComponent(name)}`);
  const card = page.getByRole('article', { name });
  await expect(card).toBeVisible();
  return card;
}
