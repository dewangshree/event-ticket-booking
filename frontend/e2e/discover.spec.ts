import { bookEvent, createEvent, deleteEvent, eventDraft } from './support/api';
import { expect, openDiscoverFor, test } from './support/fixtures';

test.use({ signedInAs: 'customer' });

test.describe('discovery', () => {
  test('name search goes to the search endpoint and is kept in the URL', async ({ page, adminApi }) => {
    const event = await createEvent(adminApi);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Upcoming events' })).toBeVisible();

    const searched = page.waitForResponse(
      (r) => r.url().includes('/api/events/search?') && r.url().includes('name='),
    );
    await page.getByRole('searchbox', { name: 'Search events by name' }).fill(event.name);
    await searched;
    await expect(page).toHaveURL(/name=/);
    await expect(page.getByRole('article', { name: event.name })).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(1);

    await deleteEvent(adminApi, event.id);
  });

  test('all filters reach the API, survive a reload and clear together', async ({ page, adminApi }) => {
    const event = await createEvent(adminApi, { category: 'THEATRE', ticketPrice: 750 });
    await page.goto('/');

    await page.getByRole('button', { name: 'Theatre', exact: true }).click();
    await page.getByRole('button', { name: /More filters/ }).click();
    await page.getByLabel('Venue', { exact: true }).fill('Playwright Hall');
    await page.getByLabel('Min price (₹)').fill('800');
    await page.getByLabel('Max price (₹)').fill('100');
    await expect(page.getByText('Maximum price must be at least the minimum')).toBeVisible();

    const filtered = page.waitForResponse(
      (r) => r.url().includes('/api/events/search') && r.url().includes('maxPrice=1000'),
    );
    await page.getByLabel('Min price (₹)').fill('700');
    await page.getByLabel('Max price (₹)').fill('1000');
    const query = new URL((await filtered).url()).searchParams;
    expect(query.get('category')).toBe('THEATRE');
    expect(query.get('venue')).toBe('Playwright Hall');
    expect(query.get('minPrice')).toBe('700');
    await expect(page.getByRole('article', { name: event.name })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('list', { name: 'Active filters' })).toBeVisible();
    await expect(page.getByRole('article', { name: event.name })).toBeVisible();

    await page.getByRole('button', { name: 'Clear all' }).first().click();
    await expect(page).toHaveURL((url) => url.search === '');

    await deleteEvent(adminApi, event.id);
  });

  test('a sold-out event cannot be booked', async ({ page, adminApi }) => {
    const event = await createEvent(adminApi, { availableSeats: 0 });
    const card = await openDiscoverFor(page, event.name);

    await expect(card.getByRole('button', { name: 'Sold out' })).toBeDisabled();
    await expect(card.getByText('No seats left')).toBeVisible();

    await deleteEvent(adminApi, event.id);
  });

  test('seat counts refresh without a reload when seats are booked elsewhere', async ({
    page,
    adminApi,
    customerApi,
  }) => {
    const draft = eventDraft({ availableSeats: 20 });
    const event = await createEvent(adminApi, draft);
    await page.clock.install();
    const card = await openDiscoverFor(page, event.name);
    await expect(card.getByText('20 seats left')).toBeVisible();

    // 3 seats are booked outside this page (another tab or device) while it stays open.
    await bookEvent(customerApi, event.id, 3);
    await page.clock.fastForward('00:31');

    await expect(card.getByText('17 seats left')).toBeVisible();
  });
});
