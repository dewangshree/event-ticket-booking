import { bookEvent, createEvent } from './support/api';
import { expect, openDiscoverFor, test } from './support/fixtures';

/**
 * Requirement: tickets must be a whole number of at least 1, not above the seats available;
 * invalid requests are rejected clearly and seats available do not change.
 */
test.use({ signedInAs: 'customer' });

test('zero, fractional and too many tickets are rejected before booking', async ({ page, adminApi }) => {
  const event = await createEvent(adminApi, { availableSeats: 5 });
  const card = await openDiscoverFor(page, event.name);
  await card.getByRole('button', { name: 'Book tickets' }).click();
  const dialog = page.getByRole('dialog');
  const tickets = dialog.getByLabel('Number of tickets');

  await tickets.fill('0');
  await expect(dialog.getByText('Choose at least 1 ticket')).toBeVisible();
  await tickets.fill('1.5');
  await expect(dialog.getByText('Enter a whole number of tickets')).toBeVisible();
  await tickets.fill('6');
  await expect(dialog.getByText(/seats? (are|is) available/)).toBeVisible();
  await expect(tickets).toHaveAttribute('aria-invalid', 'true');

  // An invalid count cannot be submitted at all.
  await expect(dialog.getByRole('button', { name: 'Confirm booking' })).toBeDisabled();

  await page.keyboard.press('Escape');
  await expect(card.getByText('5 seats left')).toBeVisible();
});

test('the server rejects more tickets than remain, and seats available do not change', async ({
  page,
  adminApi,
  otherApi,
}) => {
  const event = await createEvent(adminApi, { availableSeats: 5 });
  const card = await openDiscoverFor(page, event.name);
  await card.getByRole('button', { name: 'Book tickets' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Number of tickets').fill('4');

  // Another customer takes 3 of the 5 seats after this dialog opened, so 4 no longer fit.
  await bookEvent(otherApi, event.id, 3);

  await dialog.getByRole('button', { name: 'Confirm booking' }).click();
  await expect(dialog.getByLabel('Number of tickets')).toHaveAttribute('aria-invalid', 'true');
  await expect(dialog.getByRole('heading', { name: 'Booking confirmed' })).toHaveCount(0);

  const after = await openDiscoverFor(page, event.name);
  await expect(after.getByText('2 seats left')).toBeVisible();
});

test('a sold-out event cannot be booked', async ({ page, adminApi }) => {
  const event = await createEvent(adminApi, { availableSeats: 0 });
  const card = await openDiscoverFor(page, event.name);

  await expect(card.getByRole('button', { name: 'Sold out' })).toBeDisabled();
});
