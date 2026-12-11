import { createEvent } from './support/api';
import { expect, test } from './support/fixtures';

/** Requirement: no two events may share a code; adding or updating with a taken code is rejected clearly. */
test.use({ signedInAs: 'admin' });

function inDays(days: number) {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

test('Rule: adding an event with an existing code is rejected', async ({ page, adminApi }) => {
  const existing = await test.step('Setup: an event with a code already exists', () => createEvent(adminApi));

  await test.step(`Admin fills "New event" using the same code (${existing.code}, typed in lower case)`, async () => {
    await page.goto('/admin/events/new');
    await page.getByLabel(/^Event code/).fill(existing.code.toLowerCase());
    await page.getByLabel(/^Event name/).fill('Duplicate code attempt');
    await page.getByLabel(/^Category/).selectOption('OTHER');
    await page.getByLabel(/^Venue\b/).fill('Somewhere, Pune');
    await page.getByLabel(/^Date and time/).fill(inDays(5));
    await page.getByLabel(/^Ticket price/).fill('100');
    await page.getByLabel(/^Seats available/).fill('10');
    await page.getByRole('button', { name: 'Create event' }).click();
  });

  await test.step('A clear "already" error appears on the code field and nothing is created', async () => {
    await expect(page.getByLabel(/^Event code/)).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText(/already/i).first()).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/events\/new$/);
    await expect(page.getByText('Event created')).toHaveCount(0);
  });
});

test('Rule: changing an event to another event’s code is rejected', async ({ page, adminApi }) => {
  const [first, second] = await test.step('Setup: two events exist', () =>
    Promise.all([createEvent(adminApi), createEvent(adminApi)]));
  const row = page.getByRole('row').filter({ hasText: second.code });
  const dialog = page.getByRole('dialog', { name: 'Edit event' });

  await test.step('Admin edits the second event and types the first event’s code', async () => {
    await page.goto('/admin/events');
    await page.getByRole('searchbox', { name: 'Search events' }).fill(second.name);
    await row.getByRole('button', { name: `Edit ${second.name}` }).click();
    await dialog.getByLabel(/^Event code/).fill(first.code);
    await dialog.getByRole('button', { name: 'Save changes' }).click();
  });

  await test.step('A clear "already" error appears on the code field', async () => {
    await expect(dialog.getByLabel(/^Event code/)).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog.getByText(/already/i).first()).toBeVisible();
  });

  await test.step('After cancelling, the event still has its own code', async () => {
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(row.getByText(second.code)).toBeVisible();
  });
});
