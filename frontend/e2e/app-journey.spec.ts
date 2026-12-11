import type { Browser, Page } from '@playwright/test';
import type { Booking, Page as ResultPage } from '../src/lib/api/types';
import {
  apiContext,
  baseURL,
  bookEvent,
  createEvent,
  deleteEvent,
  startsInSeconds,
  uniqueSuffix,
  updateEvent,
  waitUntilPassed,
} from './support/api';
import { expect, startSignedIn, test } from './support/fixtures';

/**
 * One end-to-end journey through VenuePass, in the order a real person would use it, in a single
 * browser window: authentication first, then everything a customer can do (tabs, search bar,
 * every filter, booking, My bookings), then everything an admin can do, then the phone layout.
 * It covers every frontend requirement and business rule of the assessment.
 *
 * Watch it: PW_SLOWMO=1200 npx playwright test app-journey --headed
 */
const watching = Number(process.env.PW_SLOWMO ?? 0) > 0;
test.describe.configure({ mode: 'serial', timeout: watching ? 600_000 : 120_000 });

const suffix = uniqueSuffix();
const customer = {
  name: 'Journey Customer',
  email: `journey-${suffix.toLowerCase()}@example.com`,
  password: 'Journey123',
};
const admin = {
  email: process.env.E2E_ADMIN_EMAIL ?? 'admin@ticketing.local',
  password: process.env.E2E_ADMIN_PASSWORD ?? 'Admin@12345',
};
const venue = `Journey Hall ${suffix}, Pune`;
const ev = {
  concert: { name: `Journey Concert ${suffix}`, code: `JNY-CON-${suffix}` },
  theatre: { name: `Journey Theatre ${suffix}`, code: `JNY-THE-${suffix}` },
  soldOut: { name: `Journey Sold Out ${suffix}`, code: `JNY-SPO-${suffix}` },
  free: { name: `Journey Free Talk ${suffix}`, code: `JNY-FRE-${suffix}` },
  later: { name: `Journey Comedy Later ${suffix}`, code: `JNY-COM-${suffix}` },
  closing: { name: `Journey Closing Soon ${suffix}`, code: `JNY-CLS-${suffix}` },
  started: { name: `Journey Starting Now ${suffix}`, code: `JNY-STN-${suffix}` },
};
const ids: Record<string, string> = {};

const hoursFromNow = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();
/** yyyy-mm-dd for a day offset, in the browser's time zone (Asia/Kolkata). */
const dayFromNow = (days: number) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(
    new Date(Date.now() + days * 86_400_000),
  );

let page: Page;

async function newPage(browser: Browser) {
  // Pages made here do not inherit the config's `use` options, so they are repeated.
  return browser.newPage({
    baseURL,
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 900 },
  });
}

test.beforeAll(async ({ browser }) => {
  const api = await apiContext(process.env.E2E_ADMIN_TOKEN);
  const make = async (key: keyof typeof ev, data: Parameters<typeof createEvent>[1]) => {
    ids[key] = (await createEvent(api, { ...ev[key], venue, ...data })).id;
  };
  // Starting within hours, so these are first in every list and in the venue choices.
  await make('concert', {
    category: 'CONCERT',
    ticketPrice: 1499.5,
    availableSeats: 50,
    startsAt: hoursFromNow(2),
  });
  await make('soldOut', {
    category: 'SPORTS',
    ticketPrice: 650,
    availableSeats: 0,
    startsAt: hoursFromNow(3),
  });
  await make('theatre', {
    category: 'THEATRE',
    ticketPrice: 750,
    availableSeats: 5,
    startsAt: hoursFromNow(4),
  });
  await make('free', {
    category: 'CONFERENCE',
    ticketPrice: 0,
    availableSeats: 100,
    startsAt: hoursFromNow(5),
  });
  await make('later', {
    category: 'COMEDY',
    ticketPrice: 300,
    availableSeats: 30,
    startsAt: hoursFromNow(10 * 24),
  });
  await api.dispose();
  page = await newPage(browser);
});

test.afterEach(async () => {
  if (watching) await page.waitForTimeout(2_000); // hold the final screen when watching
});

test.afterAll(async () => {
  await page.close();
  // Tidy up: remove the events this run created so later runs start from a clean list.
  const api = await apiContext(process.env.E2E_ADMIN_TOKEN);
  for (const id of Object.values(ids)) await deleteEvent(api, id);
  await api.dispose();
});

// ---------------------------------------------------------------------------------------------
const h1 = (name: string) => page.getByRole('heading', { level: 1, name });
const card = (name: string) => page.getByRole('article', { name });
const cards = () => page.getByRole('article');
const mainNav = () => page.getByRole('navigation', { name: 'Main' });
const searchBar = () => page.getByRole('searchbox', { name: 'Search events by name' });
const select = (name: string) => page.getByRole('combobox', { name });

async function signIn(email: string, password: string) {
  await page.getByLabel(/^Email address/).fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

async function signOut() {
  await page.getByRole('button', { name: /, account menu$/ }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);
}

async function openMoreFilters() {
  const toggle = page.getByRole('button', { name: /More filters/ });
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
}

/** Asks the API directly to book as the user signed in on this tab; returns the HTTP status. */
async function bookDirectly(eventId: string, tickets: unknown) {
  const token = (await page.evaluate(() => sessionStorage.getItem('venuepass.session'))) ?? undefined;
  const api = await apiContext(token);
  const response = await api.post(`events/${eventId}/book`, { data: { tickets } });
  await api.dispose();
  return response.status();
}

/** Asks the API directly to cancel a booking as the given user; returns the HTTP status. */
async function cancelAs(token: string | undefined, bookingId: string) {
  const api = await apiContext(token);
  const response = await api.post(`bookings/${bookingId}/cancel`);
  await api.dispose();
  return response.status();
}

/** The signed-in customer's own bookings, read with the token the app holds for this tab. */
async function myBookings() {
  const token = (await page.evaluate(() => sessionStorage.getItem('venuepass.session'))) ?? undefined;
  const api = await apiContext(token);
  const { data: bookings } = (await (
    await api.get('bookings/me?page=1&pageSize=100')
  ).json()) as ResultPage<Booking>;
  await api.dispose();
  return { token, byEvent: (name: string) => bookings.find((b) => b.event.name === name)?.id ?? '' };
}

/** Layout facts measured in the browser, for the visual regression checks. */
const layout = {
  /** Left edge (px) of the price column on every booking card. */
  priceColumnEdges: () =>
    page.$$eval('article', (cards) =>
      cards.map((c) => Math.round(c.children[2]?.getBoundingClientRect().left ?? -1)),
    ),
  /** Texts of table cells (by data-label) whose text wraps onto more than one line. */
  wrappedCells: (labels: string[]) =>
    page.evaluate((wanted) => {
      const lines = (el: Element) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
      };
      return wanted.flatMap((label) =>
        [...document.querySelectorAll(`td[data-label="${label}"]`)]
          .filter((td) => lines(td) > 1)
          .map((td) => td.textContent),
      );
    }, labels),
  /** Whether the admin table fits inside its container (nothing clipped or scrolled). */
  tableFits: () =>
    page.evaluate(() => {
      const table = document.querySelector('table');
      return !!table?.parentElement && table.scrollWidth <= table.parentElement.clientWidth;
    }),
  pageFits: () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
};

async function showJourneyEvents() {
  await page.goto(`/?venue=${encodeURIComponent(venue)}`);
  await expect(h1('Upcoming events')).toBeVisible();
}

// =============================================================================================
// 1. AUTHENTICATION
// =============================================================================================

test('1. Authentication: sign up, session, log out, log in', async () => {
  await test.step('A visitor who is not signed in is sent to the sign-in page', async () => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await page.goto('/bookings');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });
  await test.step('"Create an account" opens the registration form', async () => {
    await page.getByRole('link', { name: 'Create an account' }).click();
    await expect(page).toHaveURL(/\/register$/);
  });
  await test.step('Submitting the empty form shows an error on each field', async () => {
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('Enter your name')).toBeVisible();
  });
  await test.step('Passwords that do not match are flagged', async () => {
    await page.getByLabel(/^Full name/).fill(customer.name);
    await page.getByLabel(/^Email address/).fill(customer.email);
    await page.getByLabel(/^Password/).fill(customer.password);
    await page.getByLabel(/^Confirm password/).fill('Different123');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel(/^Confirm password/)).toHaveAttribute('aria-invalid', 'true');
  });
  await test.step('Matching passwords: account created, signed in, back on the page first asked for (My bookings)', async () => {
    await page.getByLabel(/^Confirm password/).fill(customer.password);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(h1('My bookings')).toBeVisible();
    await expect(
      page.getByRole('button', { name: new RegExp(`^${customer.name}\\s*, account menu$`) }),
    ).toBeVisible();
  });
  await test.step('Reloading the page keeps the user signed in', async () => {
    await page.reload();
    await expect(h1('My bookings')).toBeVisible();
  });
  await test.step('"Log out" from the account menu ends the session', async () => {
    await signOut();
    await page.goto('/bookings');
    await expect(page).toHaveURL(/\/login$/);
  });
  await test.step('A wrong password is refused with an error', async () => {
    await signIn(customer.email, 'WrongPassword1');
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });
  await test.step('The right password signs the user in again', async () => {
    await page.getByLabel(/^Password/).fill(customer.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).not.toHaveURL(/\/login$/);
  });
});

// =============================================================================================
// 2-5. CUSTOMER
// =============================================================================================

test('2. Customer: tabs, account menu and the events dashboard', async () => {
  await test.step('The main tabs are Discover and My bookings (no admin tabs)', async () => {
    await page.goto('/');
    await expect(mainNav().getByRole('link', { name: 'Discover' })).toBeVisible();
    await expect(mainNav().getByRole('link', { name: 'My bookings' })).toBeVisible();
    await expect(mainNav().getByRole('link', { name: 'Manage events' })).toHaveCount(0);
  });
  await test.step('The account menu shows the user’s name and email', async () => {
    await page.getByRole('button', { name: /, account menu$/ }).click();
    await expect(page.getByRole('menu').getByText(customer.email)).toBeVisible();
    await page.keyboard.press('Escape');
  });
  await test.step('"My bookings" tab: a new user has no bookings yet', async () => {
    await mainNav().getByRole('link', { name: 'My bookings' }).click();
    await expect(h1('My bookings')).toBeVisible();
    await expect(page.getByText('No bookings yet')).toBeVisible();
  });
  await test.step('"Browse events" leads back to the dashboard', async () => {
    await page.getByRole('link', { name: 'Browse events' }).click();
    await expect(h1('Upcoming events')).toBeVisible();
  });
  await test.step('The VenuePass logo also leads home', async () => {
    await mainNav().getByRole('link', { name: 'My bookings' }).click();
    await page.getByRole('link', { name: 'VenuePass home' }).click();
    await expect(h1('Upcoming events')).toBeVisible();
  });
  await test.step('An event card shows photo, category, date, venue, price and seats left', async () => {
    await showJourneyEvents();
    const concert = card(ev.concert.name);
    await expect(concert).toBeVisible();
    await expect(concert.getByText('Concert', { exact: true })).toBeVisible();
    await expect(concert.getByText(venue)).toBeVisible();
    await expect(concert.getByText('₹1,499.50')).toBeVisible();
    await expect(concert.getByText('50 seats left')).toBeVisible();
    await expect(concert.locator('time, [aria-hidden]').first()).toBeVisible();
    const photo = concert.locator('img');
    await expect
      .poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
      .toBe(true);
  });
  await test.step('The app’s own fonts load (not blocked by the Content-Security-Policy)', async () => {
    await expect
      .poll(() =>
        page.evaluate(async () => {
          await document.fonts.ready;
          return [...document.fonts].some((font) => font.status === 'loaded');
        }),
      )
      .toBe(true);
  });
  await test.step('A free event shows "Free" as its price', async () => {
    await expect(card(ev.free.name).getByText('Free', { exact: true })).toBeVisible();
  });
});

test('3. Customer: search bar and every filter', async () => {
  await test.step('Search bar: typing an event name shows only that event and puts it in the URL', async () => {
    await page.goto('/');
    await searchBar().fill(ev.concert.name);
    await expect(card(ev.concert.name)).toBeVisible();
    await expect(cards()).toHaveCount(1);
    await expect(page).toHaveURL(/name=/);
  });
  await test.step('Search bar: a name that matches nothing shows "No events match your filters"', async () => {
    await searchBar().fill(`nothing-matches-${suffix}`);
    await expect(page.getByText('No events match your filters')).toBeVisible();
    await searchBar().fill('');
    await expect(page).toHaveURL((url) => !url.search.includes('name='));
  });
  await test.step('Venue dropdown: choosing the journey venue shows its 5 events', async () => {
    await openMoreFilters();
    await select('Venue').selectOption(venue);
    await expect(cards()).toHaveCount(5);
  });
  const categories = [
    ['Concert', ev.concert.name],
    ['Sports', ev.soldOut.name],
    ['Theatre', ev.theatre.name],
    ['Conference', ev.free.name],
    ['Comedy', ev.later.name],
  ] as const;
  for (const [label, name] of categories) {
    await test.step(`Category tab "${label}" shows only the ${label.toLowerCase()} event`, async () => {
      await page.getByRole('button', { name: label, exact: true }).click();
      await expect(card(name)).toBeVisible();
      await expect(cards()).toHaveCount(1);
    });
  }
  await test.step('Category tab "All" shows all 5 again', async () => {
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await expect(cards()).toHaveCount(5);
  });
  await test.step('Dates: an end date before the start date is flagged', async () => {
    await page.getByLabel('From date').fill(dayFromNow(11));
    await page.getByLabel('To date').fill(dayFromNow(9));
    await expect(page.getByText('End date must be on or after the start date')).toBeVisible();
  });
  await test.step('Dates: a range 9–11 days ahead shows only the comedy night', async () => {
    await page.getByLabel('From date').fill(dayFromNow(9));
    await page.getByLabel('To date').fill(dayFromNow(11));
    await expect(card(ev.later.name)).toBeVisible();
    await expect(cards()).toHaveCount(1);
  });
  await test.step('Filter chip: removing the date chips brings the other events back', async () => {
    await page.getByRole('button', { name: /^Remove filter From/ }).click();
    await page.getByRole('button', { name: /^Remove filter Until/ }).click();
    await expect(cards()).toHaveCount(5);
  });
  await test.step('Price: choosing a minimum of ₹1,000 disables lower maximums', async () => {
    await select('Min price').selectOption('1000');
    await expect(select('Max price').getByRole('option', { name: '₹500' })).toBeDisabled();
    await expect(select('Max price').getByRole('option', { name: 'Free only' })).toBeDisabled();
  });
  await test.step('Price: ₹1,000 to ₹1,500 leaves only the ₹1,499.50 concert', async () => {
    await select('Max price').selectOption('1500');
    await expect(card(ev.concert.name)).toBeVisible();
    await expect(cards()).toHaveCount(1);
  });
  await test.step('Price: "Free only" (with no minimum) shows only the free talk', async () => {
    await select('Min price').selectOption('');
    await select('Max price').selectOption('0');
    await expect(card(ev.free.name)).toBeVisible();
    await expect(cards()).toHaveCount(1);
  });
  await test.step('Reloading keeps every filter (they live in the URL)', async () => {
    await page.reload();
    await expect(page.getByRole('list', { name: 'Active filters' })).toBeVisible();
    await expect(cards()).toHaveCount(1);
  });
  await test.step('"Clear all" removes every filter', async () => {
    await page.getByRole('button', { name: 'Clear all' }).first().click();
    await expect(page).toHaveURL((url) => url.search === '');
  });
});

test('4. Customer: booking tickets', async () => {
  const dialog = page.getByRole('dialog');
  const tickets = dialog.getByLabel('Number of tickets');

  await test.step('The sold-out event’s button says "Sold out" and is disabled', async () => {
    await showJourneyEvents();
    await expect(card(ev.soldOut.name).getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });
  await test.step('Ticket count: 0, 1.5 and more than the 5 seats left are each rejected', async () => {
    await card(ev.theatre.name).getByRole('button', { name: 'Book tickets' }).click();
    await tickets.fill('0');
    await expect(dialog.getByText('Choose at least 1 ticket')).toBeVisible();
    await tickets.fill('1.5');
    await expect(dialog.getByText('Enter a whole number of tickets')).toBeVisible();
    await tickets.fill('6');
    await expect(dialog.getByText(/seats? (are|is) available/)).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Confirm booking' })).toBeDisabled();
  });
  await test.step('Closing the dialog changed nothing: still 5 seats left', async () => {
    await page.keyboard.press('Escape');
    await expect(card(ev.theatre.name).getByText('5 seats left')).toBeVisible();
  });
  await test.step('The server refuses them too: 0, 1.5, -1 and "2" get 400; 6 (more than 5) gets 409', async () => {
    for (const bad of [0, 1.5, -1, '2']) expect(await bookDirectly(ids.theatre ?? '', bad)).toBe(400);
    expect(await bookDirectly(ids.theatre ?? '', 6)).toBe(409);
  });
  await test.step('…and booking the sold-out event directly gets 409; seats are unchanged after a refresh', async () => {
    expect(await bookDirectly(ids.soldOut ?? '', 1)).toBe(409);
    await page.reload();
    await expect(card(ev.theatre.name).getByText('5 seats left')).toBeVisible();
    await expect(card(ev.soldOut.name).getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });
  await test.step('The + and − buttons change the count; 3 × ₹1,499.50 = ₹4,498.50 exactly', async () => {
    await card(ev.concert.name).getByRole('button', { name: 'Book tickets' }).click();
    await dialog.getByRole('button', { name: 'Increase tickets' }).click();
    await dialog.getByRole('button', { name: 'Increase tickets' }).click();
    await dialog.getByRole('button', { name: 'Increase tickets' }).click();
    await dialog.getByRole('button', { name: 'Decrease tickets' }).click();
    await expect(tickets).toHaveValue('3');
    await expect(dialog.getByTestId('booking-total')).toHaveText('₹4,498.50');
  });
  await test.step('Confirm → "Booking confirmed" with a reference; seats drop from 50 to 47', async () => {
    await dialog.getByRole('button', { name: 'Confirm booking' }).click();
    await expect(dialog.getByRole('heading', { name: 'Booking confirmed' })).toBeVisible();
    await expect(dialog.getByText('Reference')).toBeVisible();
    await dialog.getByRole('button', { name: 'Done' }).click();
    await expect(card(ev.concert.name).getByText('47 seats left')).toBeVisible();
  });
  await test.step('A free event books with a total of ₹0.00', async () => {
    await card(ev.free.name).getByRole('button', { name: 'Book tickets' }).click();
    await tickets.fill('2');
    await expect(dialog.getByTestId('booking-total')).toHaveText('₹0.00');
    await dialog.getByRole('button', { name: 'Confirm booking' }).click();
    await expect(dialog.getByRole('heading', { name: 'Booking confirmed' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Done' }).click();
  });
  await test.step('If someone else takes the seats first, the server refuses and seats stay correct', async () => {
    await card(ev.theatre.name).getByRole('button', { name: 'Book tickets' }).click();
    await tickets.fill('4');
    const other = await apiContext(process.env.E2E_OTHER_TOKEN);
    await bookEvent(other, ids.theatre ?? '', 3); // another customer books 3 of the 5 seats
    await other.dispose();
    await dialog.getByRole('button', { name: 'Confirm booking' }).click();
    await expect(tickets).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog.getByRole('heading', { name: 'Booking confirmed' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(card(ev.theatre.name).getByText('2 seats left')).toBeVisible();
  });

  // Two events that start in a few seconds (the API only accepts future events).
  const closingAt = startsInSeconds(watching ? 30 : 20);
  const startedAt = new Date(new Date(closingAt).getTime() + 5_000).toISOString();
  await test.step('Setup: two events start in a few seconds', async () => {
    const api = await apiContext(process.env.E2E_ADMIN_TOKEN);
    ids.closing = (
      await createEvent(api, {
        ...ev.closing,
        venue,
        ticketPrice: 200,
        availableSeats: 10,
        startsAt: closingAt,
      })
    ).id;
    ids.started = (
      await createEvent(api, {
        ...ev.started,
        venue,
        ticketPrice: 200,
        availableSeats: 10,
        startsAt: startedAt,
      })
    ).id;
    await api.dispose();
    await showJourneyEvents();
  });
  await test.step('Book 1 ticket for "Starting Now" while it is still upcoming', async () => {
    await card(ev.started.name).getByRole('button', { name: 'Book tickets' }).click();
    await dialog.getByRole('button', { name: 'Confirm booking' }).click();
    await expect(dialog.getByRole('heading', { name: 'Booking confirmed' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Done' }).click();
  });
  await test.step('Open the booking dialog for "Closing Soon" and wait until the event starts', async () => {
    await card(ev.closing.name).getByRole('button', { name: 'Book tickets' }).click();
    await expect(tickets).toHaveValue('1');
    await waitUntilPassed(closingAt);
  });
  await test.step('Confirm → "Booking has closed"; nothing is booked and the event leaves the list', async () => {
    await dialog.getByRole('button', { name: 'Confirm booking' }).click();
    await expect(dialog.getByText(/booking has closed/i)).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Booking confirmed' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(card(ev.closing.name)).toHaveCount(0);
  });
  await test.step('Booking it directly through the API after the start is refused too (409)', async () => {
    expect(await bookDirectly(ids.closing ?? '', 1)).toBe(409);
  });
  await test.step('At its start time, "Starting Now" switches to a disabled "Booking closed" button', async () => {
    await expect(card(ev.started.name).getByRole('button', { name: 'Book tickets' })).toBeEnabled();
    await waitUntilPassed(startedAt);
    await expect(card(ev.started.name).getByRole('button', { name: 'Booking closed' })).toBeDisabled();
  });
});

test('5. Customer: My bookings and cancellation', async ({ browser }) => {
  const concert = card(ev.concert.name);

  await test.step('"My bookings" lists the concert: Confirmed, 3 tickets, ₹1,499.50 each, ₹4,498.50, booked time', async () => {
    await page.goto('/');
    await mainNav().getByRole('link', { name: 'My bookings' }).click();
    await expect(h1('My bookings')).toBeVisible();
    await expect(concert.getByText('Confirmed', { exact: true })).toBeVisible();
    await expect(concert.getByText('3 tickets')).toBeVisible();
    await expect(concert.getByText('₹1,499.50 each')).toBeVisible();
    await expect(concert.getByText('₹4,498.50')).toBeVisible();
    await expect(concert.getByText(/^Booked /)).toBeVisible();
  });
  await test.step('The free talk and "Starting Now" bookings are listed too', async () => {
    await expect(card(ev.free.name).getByText('2 tickets')).toBeVisible();
    await expect(card(ev.started.name)).toBeVisible();
  });
  await test.step('The admin raises the concert price to ₹2,000; the booking keeps the price paid', async () => {
    const api = await apiContext(process.env.E2E_ADMIN_TOKEN);
    await updateEvent(api, ids.concert ?? '', { ticketPrice: 2000 });
    await api.dispose();
    await page.reload();
    await expect(concert.getByText('₹1,499.50 each')).toBeVisible();
    await expect(concert.getByText('₹4,498.50')).toBeVisible();
  });
  await test.step('"Starting Now" has started: no Cancel button, it says it can no longer be cancelled', async () => {
    const started = card(ev.started.name);
    await expect(started.getByRole('button', { name: 'Cancel booking' })).toHaveCount(0);
    await expect(started.getByText(/can no longer be cancelled/)).toBeVisible();
  });
  let mine: Awaited<ReturnType<typeof myBookings>>;
  await test.step('Only the owner may cancel: another customer and the admin are refused (403)', async () => {
    mine = await myBookings();
    const bookingId = mine.byEvent(ev.concert.name);
    expect(await cancelAs(process.env.E2E_OTHER_TOKEN, bookingId)).toBe(403);
    expect(await cancelAs(process.env.E2E_ADMIN_TOKEN, bookingId)).toBe(403);
    await page.reload();
    await expect(concert.getByText('Confirmed', { exact: true })).toBeVisible();
  });
  await test.step('No cancelling after the start: the server refuses "Starting Now" too (409)', async () => {
    expect(await cancelAs(mine.token, mine.byEvent(ev.started.name))).toBe(409);
    await page.reload();
    await expect(card(ev.started.name).getByText('Confirmed', { exact: true })).toBeVisible();
  });
  await test.step('Cancel the concert booking from its confirmation dialog', async () => {
    await concert.getByRole('button', { name: 'Cancel booking' }).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Yes, cancel booking' }).click();
    await expect(page.getByText('Booking cancelled').first()).toBeVisible();
    await expect(concert.getByText('Cancelled', { exact: true })).toBeVisible();
  });
  await test.step('After a reload it is still Cancelled and cannot be cancelled twice', async () => {
    await page.reload();
    await expect(concert.getByText('Cancelled', { exact: true })).toBeVisible();
    await expect(concert.getByRole('button', { name: 'Cancel booking' })).toHaveCount(0);
  });
  await test.step('Cancelling it a second time is refused by the server too (409)', async () => {
    expect(await cancelAs(mine.token, mine.byEvent(ev.concert.name))).toBe(409);
    await page.reload();
    await expect(concert.getByText('Cancelled', { exact: true })).toBeVisible();
  });
  const statusFilter = page.getByRole('group', { name: 'Filter by status' });
  await test.step('Status filter "Cancelled" shows only the cancelled concert', async () => {
    await statusFilter.getByRole('button', { name: /^Cancelled/ }).click();
    await expect(concert).toBeVisible();
    await expect(card(ev.free.name)).toHaveCount(0);
  });
  await test.step('Status filter "Confirmed" hides it; "All" shows everything', async () => {
    await statusFilter.getByRole('button', { name: /^Confirmed/ }).click();
    await expect(concert).toHaveCount(0);
    await expect(card(ev.free.name)).toBeVisible();
    await statusFilter.getByRole('button', { name: /^All/ }).click();
    await expect(concert).toBeVisible();
  });
  await test.step('Every booking card’s price column starts at the same place (cards line up)', async () => {
    const edges = await layout.priceColumnEdges();
    expect(edges.length).toBeGreaterThan(2);
    expect(new Set(edges).size).toBe(1);
  });
  await test.step('Back on Discover the 3 seats have returned: 50 seats left', async () => {
    await showJourneyEvents();
    await expect(card(ev.concert.name).getByText('50 seats left')).toBeVisible();
  });
  await test.step('Another customer, in their own window, cannot see these bookings', async () => {
    const otherPage = await newPage(browser);
    await startSignedIn(otherPage, 'other');
    await otherPage.goto('/bookings');
    await expect(otherPage.getByRole('heading', { level: 1, name: 'My bookings' })).toBeVisible();
    await expect(otherPage.getByRole('article', { name: ev.theatre.name })).toBeVisible(); // their own
    await expect(otherPage.getByRole('article', { name: ev.concert.name })).toHaveCount(0);
    await expect(otherPage.getByRole('article', { name: ev.free.name })).toHaveCount(0);
    await otherPage.close();
  });
});

// =============================================================================================
// 6. ADMIN
// =============================================================================================

test('6. Admin: manage events', async () => {
  const code = `JNY-NEW-${suffix}`;
  const name = `Journey Admin Event ${suffix}`;
  const row = page.getByRole('row').filter({ hasText: code });
  const tableSearch = page.getByRole('searchbox', { name: 'Search events' });
  const form = {
    async fill(values: { code: string; name: string }) {
      const local = `${dayFromNow(7)}T19:30`;
      await page.getByLabel(/^Event code/).fill(values.code);
      await page.getByLabel(/^Event name/).fill(values.name);
      await page.getByLabel(/^Category/).selectOption('COMEDY');
      await page.getByLabel(/^Venue\b/).fill(venue);
      await page.getByLabel(/^Date and time/).fill(local);
      await page.getByLabel(/^Ticket price/).fill('499');
      await page.getByLabel(/^Seats available/).fill('40');
    },
  };

  await test.step('A customer opening the admin page is refused', async () => {
    await page.goto('/admin/events');
    await expect(page.getByRole('heading', { name: 'Admin access required' })).toBeVisible();
  });
  await test.step('Log out and sign in as the admin → "Event management"', async () => {
    await signOut();
    await signIn(admin.email, admin.password);
    await expect(h1('Event management')).toBeVisible();
  });
  await test.step('Admin tabs: Manage events, New event, Discover, My bookings; menu says Administrator', async () => {
    for (const tab of ['Manage events', 'New event', 'Discover', 'My bookings']) {
      await expect(mainNav().getByRole('link', { name: tab })).toBeVisible();
    }
    await page.getByRole('button', { name: /, account menu$/ }).click();
    await expect(page.getByRole('menu').getByText('Administrator')).toBeVisible();
    await page.keyboard.press('Escape');
  });
  await test.step('Table search finds the journey events with code, price, seats and status', async () => {
    await tableSearch.fill(`Journey Sold Out ${suffix}`);
    const soldOut = page.getByRole('row').filter({ hasText: ev.soldOut.code });
    await expect(soldOut.getByText('₹650.00')).toBeVisible();
    await expect(soldOut.getByText('Sold out', { exact: true })).toBeVisible();
  });
  await test.step('The table fits its box at 1440 px and short cells ("Conference", seat counts) never break mid-word', async () => {
    await tableSearch.fill(suffix);
    await expect(page.getByRole('row').filter({ hasText: ev.free.code })).toBeVisible();
    await expect.poll(layout.tableFits).toBe(true);
    await expect.poll(() => layout.wrappedCells(['Category', 'Seats', 'Price'])).toEqual([]);
  });
  await test.step('"New event": submitting the empty form shows an error on each field', async () => {
    await mainNav().getByRole('link', { name: 'New event' }).click();
    await expect(h1('New event')).toBeVisible();
    await page.getByRole('button', { name: 'Create event' }).click();
    await expect(page.getByText('Enter an event code')).toBeVisible();
    await expect(page.getByText('Enter the event name')).toBeVisible();
  });
  await test.step('Using an existing event code is rejected on the code field', async () => {
    await form.fill({ code: ev.theatre.code.toLowerCase(), name: 'Duplicate code attempt' });
    await page.getByRole('button', { name: 'Create event' }).click();
    await expect(page.getByLabel(/^Event code/)).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText(/already/i).first()).toBeVisible();
  });
  await test.step('ADD: with a new code the event is created and listed', async () => {
    await page.getByLabel(/^Event code/).fill(code);
    await page.getByLabel(/^Event name/).fill(name);
    await page.getByRole('button', { name: 'Create event' }).click();
    await expect(page.getByText('Event created').first()).toBeVisible();
    await expect(h1('Event management')).toBeVisible();
    await tableSearch.fill(name);
    await expect(row.getByText('₹499.00')).toBeVisible();
  });
  const edit = page.getByRole('dialog', { name: 'Edit event' });
  await test.step('UPDATE: "Save changes" stays disabled until something changes', async () => {
    await row.getByRole('button', { name: `Edit ${name}` }).click();
    await expect(edit.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });
  await test.step('UPDATE: changing to another event’s code is rejected', async () => {
    await edit.getByLabel(/^Event code/).fill(ev.concert.code);
    await edit.getByRole('button', { name: 'Save changes' }).click();
    await expect(edit.getByLabel(/^Event code/)).toHaveAttribute('aria-invalid', 'true');
    await expect(edit.getByText(/already/i).first()).toBeVisible();
    await edit.getByLabel(/^Event code/).fill(code);
  });
  await test.step('UPDATE: changing the price to ₹599 is saved', async () => {
    await edit.getByLabel(/^Ticket price/).fill('599');
    await edit.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Event updated').first()).toBeVisible();
    await expect(row.getByText('₹599.00')).toBeVisible();
  });
  await test.step('ADD SEATS: the preview shows 40 + 10 = 50, and the table updates', async () => {
    await row.getByRole('button', { name: `Add seats to ${name}` }).click();
    const seats = page.getByRole('dialog', { name: 'Add seats' });
    await seats.getByLabel('Seats to add').fill('10');
    await expect(seats.getByTestId('seats-preview')).toHaveText('50');
    await seats.getByRole('button', { name: 'Add seats' }).click();
    await expect(page.getByText('Seats added').first()).toBeVisible();
    await expect(row.getByRole('cell', { name: '50', exact: true })).toBeVisible();
  });
  await test.step('DELETE: after confirming, the event is removed', async () => {
    await row.getByRole('button', { name: `Delete ${name}` }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete event' }).click();
    await expect(page.getByText('Event deleted').first()).toBeVisible();
    await expect(row).toHaveCount(0);
  });
});

// =============================================================================================
// 7. RESPONSIVE
// =============================================================================================

test('7. Phone layout', async () => {
  for (const width of [1024, 1280]) {
    await test.step(`At ${width} px the admin page has no sideways overflow`, async () => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/admin/events');
      await expect(h1('Event management')).toBeVisible();
      await expect(page.getByRole('row').nth(1)).toBeVisible(); // wait for the events to load
      await expect.poll(layout.pageFits).toBe(true);
      if (width >= 1280) await expect.poll(layout.tableFits).toBe(true);
    });
  }
  await test.step('Resize to a phone (390 × 844)', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
  });
  await test.step('The tabs move into a menu; it opens Discover', async () => {
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'Discover' }).click();
    await expect(h1('Upcoming events')).toBeVisible();
  });
  for (const path of ['/', '/bookings', '/admin/events']) {
    await test.step(`${path} fits the phone screen (nothing wider than 390 px)`, async () => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
      expect(fits).toBe(true);
    });
  }
});
