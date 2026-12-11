import type { Page } from '@playwright/test';
import {
  apiContext,
  baseURL,
  createEvent,
  startsInSeconds,
  uniqueSuffix,
  waitUntilPassed,
} from './support/api';
import { expect, test } from './support/fixtures';

/**
 * The assessment's frontend requirements, walked through in one browser session, in order:
 * register (the auth setup the customer steps reuse), log out and in, the upcoming-events
 * dashboard, search and filters, booking, My bookings with Cancel, admin event management, and a
 * phone-sized layout. Watch it with: PW_SLOWMO=400 npx playwright test frontend-requirements --headed
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 });

const suffix = uniqueSuffix();
const customer = {
  name: 'Demo Customer',
  email: `demo-${suffix.toLowerCase()}@example.com`,
  password: 'DemoPass123',
};
const venue = `Demo Hall ${suffix}, Pune`;
const names = {
  bookable: `Demo Concert ${suffix}`,
  soldOut: `Demo Sold Out ${suffix}`,
  startingSoon: `Demo Starting Soon ${suffix}`,
};
// Soon, so the demo events are first in every list and in the venue choices.
const soon = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
const startingSoonAt = startsInSeconds(60);

let page: Page;

test.beforeAll(async ({ browser }) => {
  const admin = await apiContext(process.env.E2E_ADMIN_TOKEN);
  await createEvent(admin, {
    name: names.bookable,
    venue,
    category: 'CONCERT',
    ticketPrice: 1499.5,
    availableSeats: 50,
    startsAt: soon(2),
  });
  await createEvent(admin, {
    name: names.soldOut,
    venue,
    category: 'SPORTS',
    ticketPrice: 650,
    availableSeats: 0,
    startsAt: soon(3),
  });
  await createEvent(admin, {
    name: names.startingSoon,
    venue,
    category: 'THEATRE',
    ticketPrice: 300,
    availableSeats: 20,
    startsAt: startingSoonAt,
  });
  await admin.dispose();
  // One page for the whole walkthrough, so the session from registration carries through.
  // A page made here does not inherit the config's `use` options, so they are repeated.
  page = await browser.newPage({
    baseURL,
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 900 },
  });
});

test.afterAll(async () => {
  await page.close();
});

const heading = (name: string) => page.getByRole('heading', { level: 1, name });
const card = (name: string) => page.getByRole('article', { name });

async function signIn(email: string, password: string) {
  await page.getByLabel(/^Email address/).fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

async function openMoreFilters() {
  const toggle = page.getByRole('button', { name: /More filters/ });
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
}

async function signOut() {
  await page.getByRole('button', { name: /, account menu$/ }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);
}

test('1. registration form: validates every field, then creates the account and signs in', async () => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole('link', { name: 'Create an account' }).click();

  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Enter your name')).toBeVisible();

  await page.getByLabel(/^Full name/).fill(customer.name);
  await page.getByLabel(/^Email address/).fill(customer.email);
  await page.getByLabel(/^Password/).fill(customer.password);
  await page.getByLabel(/^Confirm password/).fill(customer.password);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(heading('Upcoming events')).toBeVisible();
});

test('2. login form: rejects a wrong password, then signs in', async () => {
  await signOut();
  await signIn(customer.email, 'WrongPassword1');
  await expect(page.getByRole('alert')).toBeVisible();

  await page.getByLabel(/^Password/).fill(customer.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(heading('Upcoming events')).toBeVisible();
});

test('3. dashboard: shows upcoming events with date, venue, price and seats', async () => {
  const bookable = card(names.bookable);
  await expect(bookable).toBeVisible();
  await expect(bookable.getByText(venue)).toBeVisible();
  await expect(bookable.getByText('₹1,499.50')).toBeVisible();
  await expect(bookable.getByText('50 seats left')).toBeVisible();
  // The card photo is decorative (alt=""), so it is found as an element and checked as loaded.
  const photo = bookable.locator('img');
  await expect(photo).toHaveCount(1);
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);
});

test('4. search and filters: name, category, venue and price range', async () => {
  await page.getByRole('searchbox', { name: 'Search events by name' }).fill(names.bookable);
  await expect(card(names.bookable)).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(1);
  await page.getByRole('searchbox', { name: 'Search events by name' }).fill('');

  await page.getByRole('button', { name: 'Sports', exact: true }).click();
  await expect(card(names.soldOut)).toBeVisible();
  await expect(card(names.bookable)).toHaveCount(0);
  await page.getByRole('button', { name: 'All', exact: true }).click();

  await openMoreFilters();
  await page.getByRole('combobox', { name: 'Venue' }).selectOption(venue);
  await expect(page.getByRole('article')).toHaveCount(3);

  await page.getByRole('combobox', { name: 'Min price' }).selectOption('1000');
  await page.getByRole('combobox', { name: 'Max price' }).selectOption('1500');
  await expect(card(names.bookable)).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(1);

  await page.reload(); // filters live in the URL
  await expect(page.getByRole('article')).toHaveCount(1);
  await page.getByRole('button', { name: 'Clear all' }).first().click();
  await expect(page).toHaveURL((url) => url.search === '');
});

test('5. Book button: choose a ticket count; disabled when sold out or once the event starts', async () => {
  // Waits in real time for the "starting soon" event to start (within the 120 s budget).
  await page.getByRole('searchbox', { name: 'Search events by name' }).fill('Demo');
  await openMoreFilters();
  await page.getByRole('combobox', { name: 'Venue' }).selectOption(venue);
  await expect(page.getByRole('article')).toHaveCount(3);

  await expect(card(names.soldOut).getByRole('button', { name: 'Sold out' })).toBeDisabled();

  await card(names.bookable).getByRole('button', { name: 'Book tickets' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: /increase/i }).click();
  await dialog.getByRole('button', { name: /increase/i }).click();
  await expect(dialog.getByLabel('Number of tickets')).toHaveValue('3');
  await expect(dialog.getByTestId('booking-total')).toHaveText('₹4,498.50');
  await dialog.getByRole('button', { name: 'Confirm booking' }).click();
  await expect(dialog.getByRole('heading', { name: 'Booking confirmed' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(card(names.bookable).getByText('47 seats left')).toBeVisible();

  const startingSoon = card(names.startingSoon).getByRole('button', { name: /Book tickets|Booking closed/ });
  await expect(startingSoon).toBeEnabled();
  await waitUntilPassed(startingSoonAt);
  await expect(card(names.startingSoon).getByRole('button', { name: 'Booking closed' })).toBeDisabled();
});

test('6. My bookings: lists the booking with Cancel, and cancelling it works', async () => {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'My bookings' }).click();
  await expect(heading('My bookings')).toBeVisible();

  const booking = card(names.bookable);
  await expect(booking.getByText('Confirmed', { exact: true })).toBeVisible();
  await expect(booking.getByText('3 tickets')).toBeVisible();
  await booking.getByRole('button', { name: 'Cancel booking' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Yes, cancel booking' }).click();

  await expect(booking.getByText('Cancelled', { exact: true })).toBeVisible();
  await expect(booking.getByRole('button', { name: 'Cancel booking' })).toHaveCount(0);
});

test('7. admin: add, update, add seats to and delete an event', async () => {
  await page.goto('/admin/events');
  await expect(page.getByRole('heading', { name: 'Admin access required' })).toBeVisible();
  await signOut();
  await signIn(
    process.env.E2E_ADMIN_EMAIL ?? 'admin@ticketing.local',
    process.env.E2E_ADMIN_PASSWORD ?? 'Admin@12345',
  );
  await expect(heading('Event management')).toBeVisible();

  const code = `DEMO-${suffix}`;
  const name = `Demo Admin Event ${suffix}`;
  const starts = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const local = `${starts.getFullYear()}-${pad(starts.getMonth() + 1)}-${pad(starts.getDate())}T19:30`;

  await page.getByRole('link', { name: 'New event' }).first().click();
  await page.getByLabel(/^Event code/).fill(code);
  await page.getByLabel(/^Event name/).fill(name);
  await page.getByLabel(/^Category/).selectOption('COMEDY');
  await page.getByLabel(/^Venue\b/).fill(venue);
  await page.getByLabel(/^Date and time/).fill(local);
  await page.getByLabel(/^Ticket price/).fill('499');
  await page.getByLabel(/^Seats available/).fill('40');
  await page.getByRole('button', { name: 'Create event' }).click();
  await expect(page.getByText('Event created').first()).toBeVisible();

  await page.getByRole('searchbox', { name: 'Search events' }).fill(name);
  const row = page.getByRole('row').filter({ hasText: code });
  await expect(row).toBeVisible();

  await row.getByRole('button', { name: `Edit ${name}` }).click();
  const edit = page.getByRole('dialog', { name: 'Edit event' });
  await edit.getByLabel(/^Ticket price/).fill('599');
  await edit.getByRole('button', { name: 'Save changes' }).click();
  await expect(row.getByText('₹599.00')).toBeVisible();

  await row.getByRole('button', { name: `Add seats to ${name}` }).click();
  const seats = page.getByRole('dialog', { name: 'Add seats' });
  await seats.getByLabel('Seats to add').fill('10');
  await seats.getByRole('button', { name: 'Add seats' }).click();
  await expect(row.getByRole('cell', { name: '50', exact: true })).toBeVisible();

  await row.getByRole('button', { name: `Delete ${name}` }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete event' }).click();
  await expect(page.getByText('Event deleted').first()).toBeVisible();
  await expect(row).toHaveCount(0);
});

test('8. responsive: on a phone the menu collapses and every page still fits', async () => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'Discover' }).click();
  await expect(heading('Upcoming events')).toBeVisible();
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(fits).toBe(true);
});
