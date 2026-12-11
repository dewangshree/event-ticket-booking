import { bookEvent, createEvent, startsInSeconds, waitUntilPassed } from './support/api';
import { expect, openDiscoverFor, openMyBooking, test } from './support/fixtures';

/**
 * Requirement: only the booker can cancel, only before the event starts; cancelling marks the
 * booking cancelled and returns its tickets; a booking cannot be cancelled twice.
 */
test.use({ signedInAs: 'customer' });

test('Rule: cancelling marks it cancelled, returns the seats, and cannot be repeated', async ({
  page,
  adminApi,
  customerApi,
}) => {
  const event = await test.step('Setup: an event with 10 seats; the customer books 4', async () => {
    const created = await createEvent(adminApi, { availableSeats: 10 });
    await bookEvent(customerApi, created.id, 4);
    return created;
  });
  const booking = page.getByRole('article', { name: event.name });

  await test.step('The event now shows 6 seats left', async () => {
    await expect((await openDiscoverFor(page, event.name)).getByText('6 seats left')).toBeVisible();
  });
  await test.step('In "My bookings" the customer clicks "Cancel booking" and confirms', async () => {
    await openMyBooking(page, event.name);
    await booking.getByRole('button', { name: 'Cancel booking' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Yes, cancel booking' }).click();
    await expect(page.getByText('Booking cancelled').first()).toBeVisible();
  });
  await test.step('The booking shows Cancelled', async () => {
    await expect(booking.getByText('Cancelled', { exact: true })).toBeVisible();
  });
  await test.step('After reload there is no Cancel button (cannot cancel twice)', async () => {
    await page.reload();
    await expect(booking.getByText('Cancelled', { exact: true })).toBeVisible();
    await expect(booking.getByRole('button', { name: 'Cancel booking' })).toHaveCount(0);
  });
  await test.step('The 4 seats are back: 10 seats left', async () => {
    await expect((await openDiscoverFor(page, event.name)).getByText('10 seats left')).toBeVisible();
  });
});

test('Rule: a booking cannot be cancelled once the event has started', async ({
  page,
  adminApi,
  customerApi,
}) => {
  test.slow(); // waits in real time for the event to start
  const startsAt = startsInSeconds(10);
  const event = await test.step('Setup: an event starting in 10 seconds; the customer books 1', async () => {
    const created = await createEvent(adminApi, { startsAt });
    await bookEvent(customerApi, created.id, 1);
    return created;
  });
  await test.step('Wait until the event has started', () => waitUntilPassed(startsAt));
  await test.step('"My bookings" shows no Cancel button and says it can no longer be cancelled', async () => {
    const booking = await openMyBooking(page, event.name);
    await expect(booking.getByText('Confirmed', { exact: true })).toBeVisible();
    await expect(booking.getByRole('button', { name: 'Cancel booking' })).toHaveCount(0);
    await expect(booking.getByText(/can no longer be cancelled/)).toBeVisible();
  });
});
