import { createEvent, startsInSeconds, waitUntilPassed } from './support/api';
import { expect, openDiscoverFor, openMyBooking, test } from './support/fixtures';

/** Requirement: an event whose date and time have passed cannot be booked. */
test.use({ signedInAs: 'customer' });

test('booking is refused once the event has started, even from a dialog opened before', async ({
  page,
  adminApi,
}) => {
  test.slow(); // waits in real time for the event to start
  const startsAt = startsInSeconds(12);
  const event = await createEvent(adminApi, { startsAt, availableSeats: 10 });

  const card = await openDiscoverFor(page, event.name);
  await card.getByRole('button', { name: 'Book tickets' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Number of tickets').fill('2');

  await waitUntilPassed(startsAt);
  await dialog.getByRole('button', { name: 'Confirm booking' }).click();

  await expect(dialog.getByText(/booking has closed/i)).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Booking confirmed' })).toHaveCount(0);

  // No booking was recorded, and the started event is no longer offered.
  await expect(await openMyBooking(page, event.name)).toHaveCount(0);
  await page.goto(`/?name=${encodeURIComponent(event.name)}`);
  await expect(page.getByRole('article', { name: event.name })).toHaveCount(0);
});
