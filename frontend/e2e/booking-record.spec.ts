import { createEvent, updateEvent } from './support/api';
import { expect, openDiscoverFor, openMyBooking, test } from './support/fixtures';

/**
 * Requirement: every booking is stored with the user, event, tickets, total price (price at
 * booking time × tickets), booking date and time, and a status.
 */
test.use({ signedInAs: 'customer' });

test('a booking shows its event, tickets, exact total, booking time and status, and keeps its price', async ({
  page,
  adminApi,
}) => {
  const event = await createEvent(adminApi, { ticketPrice: 1499.5, availableSeats: 10 });
  const card = await openDiscoverFor(page, event.name);
  await card.getByRole('button', { name: 'Book tickets' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Number of tickets').fill('3');
  await expect(dialog.getByTestId('booking-total')).toHaveText('₹4,498.50');
  await dialog.getByRole('button', { name: 'Confirm booking' }).click();
  await expect(dialog.getByRole('heading', { name: 'Booking confirmed' })).toBeVisible();

  const booking = await openMyBooking(page, event.name);
  await expect(booking.getByText('Confirmed', { exact: true })).toBeVisible();
  await expect(booking.getByText('3 tickets')).toBeVisible();
  await expect(booking.getByText('₹1,499.50 each')).toBeVisible();
  await expect(booking.getByText('₹4,498.50')).toBeVisible();
  await expect(booking.getByText(/^Booked /)).toBeVisible();
  await expect(booking.getByText(event.venue)).toBeVisible();

  // The admin raises the price later; the booking keeps the price paid.
  await updateEvent(adminApi, event.id, { ticketPrice: 2000 });
  await page.reload();
  await expect(booking.getByText('₹1,499.50 each')).toBeVisible();
  await expect(booking.getByText('₹4,498.50')).toBeVisible();
});

test('a booking belongs to the user who made it', async ({ page, adminApi, customerApi }) => {
  const event = await createEvent(adminApi);
  await customerApi.post(`events/${event.id}/book`, { data: { tickets: 1 } });

  await expect((await openMyBooking(page, event.name)).getByText('Confirmed', { exact: true })).toBeVisible();
});

test.describe('as another customer', () => {
  test.use({ signedInAs: 'other' });

  test('does not see someone else’s booking, so cannot cancel it', async ({
    page,
    adminApi,
    customerApi,
  }) => {
    const event = await createEvent(adminApi);
    await customerApi.post(`events/${event.id}/book`, { data: { tickets: 2 } });

    await expect(await openMyBooking(page, event.name)).toHaveCount(0);
  });
});
