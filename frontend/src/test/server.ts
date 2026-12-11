import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { page } from './fixtures';

/**
 * Isolated HTTP layer for component tests: requests go through the real Axios client and are
 * answered here. Unhandled requests fail the test, so a test cannot silently hit a wrong URL.
 */
export const defaultHandlers = [
  http.get('*/api/events', () => HttpResponse.json(page([]))),
  http.get('*/api/events/search', () => HttpResponse.json(page([]))),
  http.get('*/api/bookings/me', () => HttpResponse.json(page([]))),
];

export const server = setupServer(...defaultHandlers);
export { http, HttpResponse };
