import { createEvent, updateEvent } from './support/api';
import { expect, openDiscoverFor, openMyBooking, test } from './support/fixtures';

/**
 * Requirement: every booking is stored with the user, event, tickets, total price (price at
 * booking time × tickets), booking date and time, and a status.
 */
test.use({ signedInAs: 'customer' });

test('Rule: a booking stores event, tickets, total, time and status, and keeps its price', async ({
  page,
  adminApi,
}) => {
  const event = await test.step('Setup: an event at ₹1,499.50', () =>
    createEvent(adminApi, { ticketPrice: 1499.5, availableSeats: 10 }));
  const booking = page.getByRole('article', { name: event.name });

  await test.step('Customer books 3 tickets (total ₹4,498.50)', async () => {
    const card = await openDiscoverFor(page, event.name);
    await card.getByRole('button', { name: 'Book tickets' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Number of tickets').fill('3');
    await expect(dialog.getByTestId('booking-total')).toHaveText('₹4,498.50');
    await dialog.getByRole('button', { name: 'Confirm booking' }).click();
    await expect(dialog.getByRole('heading', { name: 'Booking confirmed' })).toBeVisible();
  });
  await test.step('"My bookings" shows: Confirmed, 3 tickets, ₹1,499.50 each, ₹4,498.50, booked time, venue', async () => {
    await openMyBooking(page, event.name);
    await expect(booking.getByText('Confirmed', { exact: true })).toBeVisible();
    await expect(booking.getByText('3 tickets')).toBeVisible();
    await expect(booking.getByText('₹1,499.50 each')).toBeVisible();
    await expect(booking.getByText('₹4,498.50')).toBeVisible();
    await expect(booking.getByText(/^Booked /)).toBeVisible();
    await expect(booking.getByText(event.venue)).toBeVisible();
  });
  await test.step('Admin raises the ticket price to ₹2,000', async () => {
    await updateEvent(adminApi, event.id, { ticketPrice: 2000 });
  });
  await test.step('After reload the booking still shows the price paid (₹1,499.50, total ₹4,498.50)', async () => {
    await page.reload();
    await expect(booking.getByText('₹1,499.50 each')).toBeVisible();
    await expect(booking.getByText('₹4,498.50')).toBeVisible();
  });
});

test('Rule: the booking belongs to the user who made it', async ({ page, adminApi, customerApi }) => {
  const event = await test.step('Setup: this customer books 1 ticket', async () => {
    const created = await createEvent(adminApi);
    await customerApi.post(`events/${created.id}/book`, { data: { tickets: 1 } });
    return created;
  });
  await test.step('It appears in this customer’s "My bookings"', async () => {
    const booking = await openMyBooking(page, event.name);
    await expect(booking.getByText('Confirmed', { exact: true })).toBeVisible();
  });
});

test.describe('as another customer', () => {
  test.use({ signedInAs: 'other' });

  test('Rule: another customer cannot see (or cancel) someone else’s booking', async ({
    page,
    adminApi,
    customerApi,
  }) => {
    const event = await test.step('Setup: the first customer books 2 tickets', async () => {
      const created = await createEvent(adminApi);
      await customerApi.post(`events/${created.id}/book`, { data: { tickets: 2 } });
      return created;
    });
    await test.step('The other customer’s "My bookings" does not show it', async () => {
      await expect(await openMyBooking(page, event.name)).toHaveCount(0);
    });
  });
});
