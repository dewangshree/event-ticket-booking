import { createEvent, startsInSeconds, waitUntilPassed } from './support/api';
import { expect, openDiscoverFor, openMyBooking, test } from './support/fixtures';

/** Requirement: an event whose date and time have passed cannot be booked. */
test.use({ signedInAs: 'customer' });

test('Rule: an event that has started cannot be booked', async ({ page, adminApi }) => {
  test.slow(); // waits in real time for the event to start
  const startsAt = startsInSeconds(12);
  const event = await test.step('Setup: an event that starts in 12 seconds', () =>
    createEvent(adminApi, { startsAt, availableSeats: 10 }));
  const dialog = page.getByRole('dialog');

  await test.step('Customer opens the booking dialog before it starts and picks 2 tickets', async () => {
    const card = await openDiscoverFor(page, event.name);
    await card.getByRole('button', { name: 'Book tickets' }).click();
    await dialog.getByLabel('Number of tickets').fill('2');
  });
  await test.step('Wait until the event has started', () => waitUntilPassed(startsAt));
  await test.step('Confirm → "Booking has closed", no confirmation', async () => {
    await dialog.getByRole('button', { name: 'Confirm booking' }).click();
    await expect(dialog.getByText(/booking has closed/i)).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Booking confirmed' })).toHaveCount(0);
  });
  await test.step('No booking was saved in "My bookings"', async () => {
    await expect(await openMyBooking(page, event.name)).toHaveCount(0);
  });
  await test.step('The started event is no longer listed', async () => {
    await page.goto(`/?name=${encodeURIComponent(event.name)}`);
    await expect(page.getByRole('article', { name: event.name })).toHaveCount(0);
  });
});
