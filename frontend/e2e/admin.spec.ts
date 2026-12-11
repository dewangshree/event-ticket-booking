import { createEvent, uniqueSuffix } from './support/api';
import { expect, test } from './support/fixtures';

test.use({ signedInAs: 'admin' });

function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

test('an admin creates, edits, adds seats to and deletes an event', async ({ page }) => {
  const suffix = uniqueSuffix();
  const code = `UI-${suffix}`;
  const name = `Admin Flow ${suffix}`;

  await page.goto('/admin/events/new');
  await page.getByRole('button', { name: 'Create event' }).click();
  await expect(page.getByText('Enter an event code')).toBeVisible();
  await expect(page.getByText('Enter the event name')).toBeVisible();

  await page.getByLabel(/^Event code/).fill(code.toLowerCase());
  await page.getByLabel(/^Event name/).fill(name);
  await page.getByLabel(/^Category/).selectOption('COMEDY');
  await page.getByLabel(/^Venue\b/).fill('Canvas Laugh Club, Mumbai');
  await page.getByLabel(/^Date and time/).fill(toLocalInput(new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)));
  await page.getByLabel(/^Ticket price/).fill('650.50');
  await page.getByLabel(/^Seats available/).fill('40');
  await page.getByRole('button', { name: 'Create event' }).click();

  await expect(page).toHaveURL(/\/admin\/events$/);
  await expect(page.getByText('Event created').first()).toBeVisible();

  await page.getByRole('searchbox', { name: 'Search events' }).fill(name);
  const row = page.getByRole('row').filter({ hasText: code });
  await expect(row).toBeVisible();
  await expect(row.getByText('₹650.50')).toBeVisible();

  await row.getByRole('button', { name: `Edit ${name}` }).click();
  const edit = page.getByRole('dialog', { name: 'Edit event' });
  await expect(edit.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  await edit.getByLabel(/^Ticket price/).fill('700');
  await edit.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Event updated').first()).toBeVisible();
  await expect(row.getByText('₹700.00')).toBeVisible();

  await row.getByRole('button', { name: `Add seats to ${name}` }).click();
  const seats = page.getByRole('dialog', { name: 'Add seats' });
  await seats.getByLabel('Seats to add').fill('10');
  await expect(seats.getByTestId('seats-preview')).toHaveText('50');
  await seats.getByRole('button', { name: 'Add seats' }).click();
  await expect(page.getByText('Seats added').first()).toBeVisible();
  await expect(row.getByRole('cell', { name: '50', exact: true })).toBeVisible();

  await row.getByRole('button', { name: `Delete ${name}` }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete event' }).click();
  await expect(page.getByText('Event deleted').first()).toBeVisible();
  await expect(row).toHaveCount(0);
});

test('a duplicate event code is reported on the code field', async ({ page, adminApi }) => {
  const existing = await createEvent(adminApi);

  await page.goto('/admin/events/new');
  await page.getByLabel(/^Event code/).fill(existing.code);
  await page.getByLabel(/^Event name/).fill('Duplicate code');
  await page.getByLabel(/^Category/).selectOption('OTHER');
  await page.getByLabel(/^Venue\b/).fill('Somewhere');
  await page.getByLabel(/^Date and time/).fill(toLocalInput(new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)));
  await page.getByLabel(/^Ticket price/).fill('1');
  await page.getByLabel(/^Seats available/).fill('1');
  await page.getByRole('button', { name: 'Create event' }).click();

  await expect(page.getByLabel(/^Event code/)).toHaveAttribute('aria-invalid', 'true');
  await expect(page).toHaveURL(/\/admin\/events\/new$/);
});
