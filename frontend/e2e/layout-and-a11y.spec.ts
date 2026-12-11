import AxeBuilder from '@axe-core/playwright';
import { apiContext, createEvent, uniqueSuffix } from './support/api';
import { expect, startSignedIn, test } from './support/fixtures';

const WIDTHS = [360, 390, 768, 1024, 1280, 1440];

const PAGES = [
  { path: '/', heading: 'Upcoming events', role: 'customer' },
  { path: '/bookings', heading: 'My bookings', role: 'customer' },
  { path: '/admin/events', heading: 'Event management', role: 'admin' },
  { path: '/admin/events/new', heading: 'New event', role: 'admin' },
] as const;

test.beforeAll(async () => {
  // Lists are never empty, and they include the widest values the API accepts: a 40-character
  // code and an unbroken 60-character name must still fit (CI caught a 18px overflow on Linux).
  const admin = await apiContext(process.env.E2E_ADMIN_TOKEN);
  await createEvent(admin);
  const suffix = uniqueSuffix();
  await createEvent(admin, {
    code: `W-${suffix}`.padEnd(40, 'X').slice(0, 40),
    name: `Widest${suffix}`.padEnd(60, 'W'),
    venue: 'Jawaharlal Nehru International Convention and Exhibition Centre, Thiruvananthapuram',
    ticketPrice: 999999.99,
    availableSeats: 999999,
    // Soonest first, so it is on the first page of every list.
    startsAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  });
  await admin.dispose();
});

test.describe('no horizontal overflow', () => {
  for (const { path, heading, role } of PAGES) {
    test(`${path} at every breakpoint`, async ({ page }) => {
      await startSignedIn(page, role);
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();

      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        // Checks the page and every scroll container (a clipped table is a bug even if the page fits).
        const overflow = await page.evaluate(() => {
          const offenders: string[] = [];
          const root = document.documentElement;
          if (root.scrollWidth > root.clientWidth)
            offenders.push(`page ${root.scrollWidth}>${root.clientWidth}`);
          for (const el of Array.from(document.querySelectorAll('main *'))) {
            const style = getComputedStyle(el);
            if (/(auto|scroll|hidden)/.test(style.overflowX) && el.scrollWidth > el.clientWidth + 1) {
              if (style.textOverflow === 'ellipsis') continue; // intentional truncation
              if (el.clientWidth <= 1) continue; // visually hidden (sr-only) text
              if (el.closest('[data-scroll-region]')) continue; // designed to scroll, e.g. category chips
              offenders.push(
                `${el.tagName.toLowerCase()}.${(el.getAttribute('class') ?? '').slice(0, 40)} ${el.scrollWidth}>${el.clientWidth}`,
              );
            }
          }
          return offenders;
        });
        expect(overflow, `overflow at ${width}px`).toEqual([]);
      }
    });
  }
});

test.describe('accessibility (axe, WCAG 2.1 A/AA)', () => {
  test('sign in and register pages', async ({ page }) => {
    for (const path of ['/login', '/register']) {
      await page.goto(path);
      await expect(page.getByRole('main')).toBeVisible();
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(violations.map((v) => `${path}: ${v.id} (${v.nodes.length})`)).toEqual([]);
    }
  });

  for (const { path, heading, role } of PAGES) {
    test(path, async ({ page }) => {
      await startSignedIn(page, role);
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await page.waitForLoadState('networkidle');
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(
        violations.map((v) => `${v.id}: ${v.help} -> ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
    });
  }
});
