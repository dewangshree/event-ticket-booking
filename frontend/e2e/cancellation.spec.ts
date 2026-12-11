import { bookEvent, createEvent, startsInSeconds, waitUntilPassed } from './support/api';
import { expect, openDiscoverFor, openMyBooking, test } from './support/fixtures';

/**
 * Requirement: only the booker can cancel, only before the event starts; cancelling marks the
 * booking cancelled and returns its tickets; a booking cannot be cancelled twice.
 */
test.use({ signedInAs: 'customer' });

test('cancelling marks the booking cancelled, returns its seats, and cannot be repeated', async ({
  page,
  adminApi,
  customerApi,
}) => {
  const event = await createEvent(adminApi, { availableSeats: 10 });
  await bookEvent(customerApi, event.id, 4);
  await expect((await openDiscoverFor(page, event.name)).getByText('6 seats left')).toBeVisible();

  const booking = await openMyBooking(page, event.name);
  await booking.getByRole('button', { name: 'Cancel booking' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Yes, cancel booking' }).click();
  await expect(page.getByText('Booking cancelled').first()).toBeVisible();
  await expect(booking.getByText('Cancelled', { exact: true })).toBeVisible();

  // No second cancellation is offered, even after a reload.
  await page.reload();
  await expect(booking.getByText('Cancelled', { exact: true })).toBeVisible();
  await expect(booking.getByRole('button', { name: 'Cancel booking' })).toHaveCount(0);

  await expect((await openDiscoverFor(page, event.name)).getByText('10 seats left')).toBeVisible();
});

test('a booking cannot be cancelled once the event has started', async ({ page, adminApi, customerApi }) => {
  test.slow(); // waits in real time for the event to start
  const startsAt = startsInSeconds(10);
  const event = await createEvent(adminApi, { startsAt });
  await bookEvent(customerApi, event.id, 1);

  await waitUntilPassed(startsAt);
  const booking = await openMyBooking(page, event.name);

  await expect(booking.getByText('Confirmed', { exact: true })).toBeVisible();
  await expect(booking.getByRole('button', { name: 'Cancel booking' })).toHaveCount(0);
  await expect(booking.getByText(/can no longer be cancelled/)).toBeVisible();
});
