import { bookEvent, createEvent } from './support/api';
import { expect, openDiscoverFor, test } from './support/fixtures';

/**
 * Requirement: tickets must be a whole number of at least 1, not above the seats available;
 * invalid requests are rejected clearly and seats available do not change.
 */
test.use({ signedInAs: 'customer' });

test('Rule: 0, 1.5 and more tickets than available are rejected', async ({ page, adminApi }) => {
  const event = await test.step('Setup: an event with 5 seats', () =>
    createEvent(adminApi, { availableSeats: 5 }));
  const card = await openDiscoverFor(page, event.name);
  const dialog = page.getByRole('dialog');
  const tickets = dialog.getByLabel('Number of tickets');

  await test.step('Customer opens the booking dialog', async () => {
    await card.getByRole('button', { name: 'Book tickets' }).click();
  });
  await test.step('Typing 0 shows "Choose at least 1 ticket"', async () => {
    await tickets.fill('0');
    await expect(dialog.getByText('Choose at least 1 ticket')).toBeVisible();
  });
  await test.step('Typing 1.5 shows "Enter a whole number of tickets"', async () => {
    await tickets.fill('1.5');
    await expect(dialog.getByText('Enter a whole number of tickets')).toBeVisible();
  });
  await test.step('Typing 6 (only 5 seats) shows how many seats are available', async () => {
    await tickets.fill('6');
    await expect(dialog.getByText(/seats? (are|is) available/)).toBeVisible();
    await expect(tickets).toHaveAttribute('aria-invalid', 'true');
  });
  await test.step('The Confirm button stays disabled', async () => {
    await expect(dialog.getByRole('button', { name: 'Confirm booking' })).toBeDisabled();
  });
  await test.step('Seats available are still 5', async () => {
    await page.keyboard.press('Escape');
    await expect(card.getByText('5 seats left')).toBeVisible();
  });
});

test('Rule: the server rejects more tickets than remain; seats do not change', async ({
  page,
  adminApi,
  otherApi,
}) => {
  const event = await test.step('Setup: an event with 5 seats', () =>
    createEvent(adminApi, { availableSeats: 5 }));
  const card = await openDiscoverFor(page, event.name);
  const dialog = page.getByRole('dialog');

  await test.step('Customer opens the booking dialog and asks for 4 tickets', async () => {
    await card.getByRole('button', { name: 'Book tickets' }).click();
    await dialog.getByLabel('Number of tickets').fill('4');
  });
  await test.step('Meanwhile another customer books 3 seats (only 2 are left now)', async () => {
    await bookEvent(otherApi, event.id, 3);
  });
  await test.step('Confirm → the server refuses and the error shows on the tickets field', async () => {
    await dialog.getByRole('button', { name: 'Confirm booking' }).click();
    await expect(dialog.getByLabel('Number of tickets')).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog.getByRole('heading', { name: 'Booking confirmed' })).toHaveCount(0);
  });
  await test.step('Seats available are 2, not changed by the refused booking', async () => {
    const after = await openDiscoverFor(page, event.name);
    await expect(after.getByText('2 seats left')).toBeVisible();
  });
});

test('Rule: a sold-out event cannot be booked', async ({ page, adminApi }) => {
  const event = await test.step('Setup: an event with 0 seats', () =>
    createEvent(adminApi, { availableSeats: 0 }));
  await test.step('Its button says "Sold out" and is disabled', async () => {
    const card = await openDiscoverFor(page, event.name);
    await expect(card.getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });
});
