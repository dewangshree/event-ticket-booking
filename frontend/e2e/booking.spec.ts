import { createEvent } from './support/api';
import { expect, openDiscoverFor, test } from './support/fixtures';

test.use({ signedInAs: 'customer' });

test('a customer books tickets, sees them in My bookings, cancels, and the seats come back', async ({
  page,
  adminApi,
}) => {
  const event = await createEvent(adminApi, { ticketPrice: 1499.5, availableSeats: 10 });
  const card = await openDiscoverFor(page, event.name);
  await expect(card.getByText('10 seats left')).toBeVisible();

  await card.getByRole('button', { name: 'Book tickets' }).click();
  const dialog = page.getByRole('dialog');
  const tickets = dialog.getByLabel('Number of tickets');

  await tickets.fill('0');
  await expect(dialog.getByText('Choose at least 1 ticket')).toBeVisible();
  await tickets.fill('1.5');
  await expect(dialog.getByText('Enter a whole number of tickets')).toBeVisible();
  await tickets.fill('11');
  await expect(dialog.getByText(/seats? (are|is) available/)).toBeVisible();

  await tickets.fill('3');
  // 3 × ₹1,499.50 computed exactly, not with floating point.
  await expect(dialog.getByTestId('booking-total')).toHaveText('₹4,498.50');
  await dialog.getByRole('button', { name: 'Confirm booking' }).click();
  await expect(dialog.getByRole('heading', { name: 'Booking confirmed' })).toBeVisible();
  await dialog.getByRole('link', { name: 'View my bookings' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'My bookings' })).toBeVisible();
  const ticket = page.getByRole('article', { name: event.name });
  await expect(ticket.getByText('Confirmed', { exact: true })).toBeVisible();
  await expect(ticket.getByText('3 tickets')).toBeVisible();

  await ticket.getByRole('button', { name: 'Cancel booking' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Yes, cancel booking' }).click();
  await expect(page.getByText('Booking cancelled').first()).toBeVisible();
  await expect(ticket.getByText('Cancelled', { exact: true })).toBeVisible();

  const after = await openDiscoverFor(page, event.name);
  await expect(after.getByText('10 seats left')).toBeVisible();
});

test('asking for more seats than remain is rejected by the server and shown on the field', async ({
  page,
  adminApi,
  customerApi,
}) => {
  const event = await createEvent(adminApi, { availableSeats: 5 });
  const card = await openDiscoverFor(page, event.name);
  await card.getByRole('button', { name: 'Book tickets' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Number of tickets').fill('4');

  // Someone else takes 3 of the 5 seats after this dialog opened.
  const other = await customerApi.post(`events/${event.id}/book`, { data: { tickets: 3 } });
  expect(other.status()).toBe(201);

  await dialog.getByRole('button', { name: 'Confirm booking' }).click();
  await expect(dialog.getByLabel('Number of tickets')).toHaveAttribute('aria-invalid', 'true');
  await expect(dialog.getByRole('heading', { name: 'Booking confirmed' })).toHaveCount(0);
});
