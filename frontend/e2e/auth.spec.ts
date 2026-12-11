import { uniqueSuffix } from './support/api';
import { expect, test } from './support/fixtures';

test.describe('authentication', () => {
  test('an anonymous visitor is sent to sign in, then back to the page they asked for', async ({ page }) => {
    await page.goto('/bookings');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

    await page.getByLabel(/^Email address/).fill(process.env.E2E_ADMIN_EMAIL ?? 'admin@ticketing.local');
    await page.getByLabel(/^Password/).fill(process.env.E2E_ADMIN_PASSWORD ?? 'Admin@12345');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'My bookings' })).toBeVisible();
  });

  test('wrong credentials show an error and keep the user on sign in', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/^Email address/).fill('nobody@example.com');
    await page.getByLabel(/^Password/).fill('WrongPassword1');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('registration validates each field, then signs the new customer in', async ({ page }) => {
    await page.goto('/register');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('Enter your name')).toBeVisible();

    await page.getByLabel(/^Full name/).fill('Playwright Customer');
    await page.getByLabel(/^Email address/).fill(`e2e-reg-${uniqueSuffix().toLowerCase()}@example.com`);
    await page.getByLabel(/^Password/).fill('Playwright1');
    await page.getByLabel(/^Confirm password/).fill('Different1');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel(/^Confirm password/)).toHaveAttribute('aria-invalid', 'true');

    await page.getByLabel(/^Confirm password/).fill('Playwright1');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Upcoming events' })).toBeVisible();
  });

  test.describe('signed in as a customer', () => {
    test.use({ signedInAs: 'customer' });

    test('the session survives a reload, admin pages are refused, and logout ends it', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1, name: 'Upcoming events' })).toBeVisible();
      await page.reload();
      await expect(page.getByRole('heading', { level: 1, name: 'Upcoming events' })).toBeVisible();

      await page.goto('/admin/events');
      await expect(page.getByRole('heading', { name: 'Admin access required' })).toBeVisible();

      await page.getByRole('button', { name: /, account menu$/ }).click();
      await page.getByRole('menuitem', { name: 'Log out' }).click();
      await expect(page).toHaveURL(/\/login$/);

      await page.goto('/bookings');
      await expect(page).toHaveURL(/\/login$/);
    });
  });
});
