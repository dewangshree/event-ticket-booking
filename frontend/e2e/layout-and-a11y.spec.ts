import AxeBuilder from '@axe-core/playwright';
import { apiContext, createEvent } from './support/api';
import { expect, startSignedIn, test } from './support/fixtures';

const WIDTHS = [360, 390, 768, 1024, 1280, 1440];

const PAGES = [
  { path: '/', heading: 'Upcoming events', role: 'customer' },
  { path: '/bookings', heading: 'My bookings', role: 'customer' },
  { path: '/admin/events', heading: 'Event management', role: 'admin' },
  { path: '/admin/events/new', heading: 'New event', role: 'admin' },
] as const;

test.beforeAll(async () => {
  // Make sure lists are never empty, so the layouts under test actually render rows and cards.
  const admin = await apiContext(process.env.E2E_ADMIN_TOKEN);
  await createEvent(admin);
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
