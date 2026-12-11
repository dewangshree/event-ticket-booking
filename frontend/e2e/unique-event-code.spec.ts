import { createEvent } from './support/api';
import { expect, test } from './support/fixtures';

/** Requirement: no two events may share a code; adding or updating with a taken code is rejected clearly. */
test.use({ signedInAs: 'admin' });

function inDays(days: number) {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

test('adding an event with a code that already exists is rejected on the code field', async ({
  page,
  adminApi,
}) => {
  const existing = await createEvent(adminApi);

  await page.goto('/admin/events/new');
  // Codes are case-insensitive, so the lower-case form is the same code.
  await page.getByLabel(/^Event code/).fill(existing.code.toLowerCase());
  await page.getByLabel(/^Event name/).fill('Duplicate code attempt');
  await page.getByLabel(/^Category/).selectOption('OTHER');
  await page.getByLabel(/^Venue\b/).fill('Somewhere, Pune');
  await page.getByLabel(/^Date and time/).fill(inDays(5));
  await page.getByLabel(/^Ticket price/).fill('100');
  await page.getByLabel(/^Seats available/).fill('10');
  await page.getByRole('button', { name: 'Create event' }).click();

  const code = page.getByLabel(/^Event code/);
  await expect(code).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText(/already/i).first()).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/events\/new$/);
  await expect(page.getByText('Event created')).toHaveCount(0);
});

test('updating an event to another event’s code is rejected and nothing changes', async ({
  page,
  adminApi,
}) => {
  const first = await createEvent(adminApi);
  const second = await createEvent(adminApi);

  await page.goto('/admin/events');
  await page.getByRole('searchbox', { name: 'Search events' }).fill(second.name);
  const row = page.getByRole('row').filter({ hasText: second.code });
  await row.getByRole('button', { name: `Edit ${second.name}` }).click();

  const dialog = page.getByRole('dialog', { name: 'Edit event' });
  await dialog.getByLabel(/^Event code/).fill(first.code);
  await dialog.getByRole('button', { name: 'Save changes' }).click();

  await expect(dialog.getByLabel(/^Event code/)).toHaveAttribute('aria-invalid', 'true');
  await expect(dialog.getByText(/already/i).first()).toBeVisible();

  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(row.getByText(second.code)).toBeVisible();
});
