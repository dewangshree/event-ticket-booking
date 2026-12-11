import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { apiError, customer, makeEvent, page } from '@/test/fixtures';
import { renderApp } from '@/test/render';
import { http, HttpResponse, server } from '@/test/server';

/** Records the query string of every request to an endpoint. */
function captureRequests(path: string, respond: () => Response = () => HttpResponse.json(page([]))) {
  const calls: URLSearchParams[] = [];
  server.use(
    http.get(`*/api${path}`, ({ request }) => {
      calls.push(new URL(request.url).searchParams);
      return respond();
    }),
  );
  return calls;
}

describe('event discovery', () => {
  it('shows upcoming events with their real details', async () => {
    server.use(
      http.get('*/api/events', () =>
        HttpResponse.json(
          page([
            makeEvent({
              name: 'Ritviz Live in Pune',
              venue: 'Mahalaxmi Lawns, Pune',
              category: 'CONCERT',
              ticketPrice: '1499.50',
              availableSeats: 120,
            }),
          ]),
        ),
      ),
    );
    renderApp('/', { as: customer });

    const card = await screen.findByRole('article', { name: 'Ritviz Live in Pune' });
    expect(within(card).getByText('Mahalaxmi Lawns, Pune')).toBeInTheDocument();
    expect(within(card).getByText('Concert')).toBeInTheDocument();
    expect(within(card).getByText('₹1,499.50')).toBeInTheDocument();
    expect(within(card).getByText('120 seats left')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Book tickets' })).toBeEnabled();
    expect(screen.getByText('1 event')).toBeInTheDocument();
  });

  it('shows a loading placeholder until events arrive', async () => {
    renderApp('/', { as: customer });
    expect(await screen.findByRole('status', { name: 'Loading events' })).toBeInTheDocument();
    expect(await screen.findByText('No upcoming events yet')).toBeInTheDocument();
  });

  it('disables booking for sold-out and started events and says why', async () => {
    server.use(
      http.get('*/api/events', () =>
        HttpResponse.json(
          page([
            makeEvent({ name: 'Sold Out Show', availableSeats: 0, isSoldOut: true }),
            makeEvent({ name: 'Already Started', hasStarted: true }),
          ]),
        ),
      ),
    );
    renderApp('/', { as: customer });

    const soldOut = await screen.findByRole('article', { name: 'Sold Out Show' });
    expect(within(soldOut).getByText('Sold out')).toBeInTheDocument();
    expect(within(soldOut).getByRole('button', { name: 'Sold out' })).toBeDisabled();

    const started = screen.getByRole('article', { name: 'Already Started' });
    expect(within(started).getByRole('button', { name: 'Booking closed' })).toBeDisabled();
  });

  it('labels free events', async () => {
    server.use(
      http.get('*/api/events', () =>
        HttpResponse.json(page([makeEvent({ name: 'Open Mic', ticketPrice: '0.00' })])),
      ),
    );
    renderApp('/', { as: customer });
    const card = await screen.findByRole('article', { name: 'Open Mic' });
    expect(within(card).getByText('Free')).toBeInTheDocument();
  });

  it('offers a retry when events cannot be loaded', async () => {
    let attempts = 0;
    server.use(
      http.get('*/api/events', () => {
        attempts += 1;
        return attempts === 1
          ? HttpResponse.json(apiError(503, 'SERVICE_UNAVAILABLE', 'Service temporarily unavailable'), {
              status: 503,
            })
          : HttpResponse.json(page([makeEvent({ name: 'Back Online' })]));
      }),
    );
    const { user } = renderApp('/', { as: customer });

    expect(await screen.findByText('Service temporarily unavailable')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('article', { name: 'Back Online' })).toBeInTheDocument();
  });
});

describe('search and filters', () => {
  it('searches by name on the server after typing stops, and keeps it in the URL', async () => {
    const calls = captureRequests('/events/search', () =>
      HttpResponse.json(page([makeEvent({ name: 'Ritviz Live' })])),
    );
    const { user, router } = renderApp('/', { as: customer });

    await user.type(await screen.findByRole('searchbox', { name: 'Search events by name' }), 'ritviz');

    expect(await screen.findByRole('article', { name: 'Ritviz Live' })).toBeInTheDocument();
    expect(calls.at(-1)?.get('name')).toBe('ritviz');
    // Debounced: one request for the whole word, not one per keystroke.
    expect(calls.filter((c) => c.get('name') === 'r')).toHaveLength(0);
    expect(router.state.location.search).toContain('name=ritviz');
  });

  it('filters by category', async () => {
    const calls = captureRequests('/events/search');
    const { user } = renderApp('/', { as: customer });

    await user.click(await screen.findByRole('button', { name: 'Sports' }));

    await waitFor(() => expect(calls.at(-1)?.get('category')).toBe('SPORTS'));
    expect(screen.getByRole('button', { name: 'Sports' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('combines venue, date range and price range filters', async () => {
    const calls = captureRequests('/events/search');
    const { user } = renderApp('/', { as: customer });

    await user.click(await screen.findByRole('button', { name: /more filters/i }));
    await user.type(screen.getByLabelText('Venue'), 'NSCI');
    await user.type(screen.getByLabelText('From date'), '2027-03-01');
    await user.type(screen.getByLabelText('To date'), '2027-03-31');
    await user.type(screen.getByLabelText('Min price (₹)'), '500');
    await user.type(screen.getByLabelText('Max price (₹)'), '2500');

    await waitFor(() => {
      const last = calls.at(-1);
      expect(last?.get('venue')).toBe('NSCI');
      expect(last?.get('from')).toBe('2027-02-28T18:30:00.000Z');
      expect(last?.get('to')).toBe('2027-03-31T18:29:59.999Z');
      expect(last?.get('minPrice')).toBe('500');
      expect(last?.get('maxPrice')).toBe('2500');
    });
  });

  it('flags an invalid price range and does not send it', async () => {
    const calls = captureRequests('/events/search');
    const { user } = renderApp('/', { as: customer });

    await user.click(await screen.findByRole('button', { name: /more filters/i }));
    await user.type(screen.getByLabelText('Min price (₹)'), '900');
    await user.type(screen.getByLabelText('Max price (₹)'), '100');

    expect(await screen.findByText('Maximum price must be at least the minimum')).toBeInTheDocument();
    expect(screen.getByLabelText('Max price (₹)')).toHaveAttribute('aria-invalid', 'true');
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(calls.some((c) => c.get('maxPrice') === '100')).toBe(false);
  });

  it('flags an end date before the start date', async () => {
    const { user } = renderApp('/', { as: customer });
    await user.click(await screen.findByRole('button', { name: /more filters/i }));
    await user.type(screen.getByLabelText('From date'), '2027-03-10');
    await user.type(screen.getByLabelText('To date'), '2027-03-01');
    expect(await screen.findByText('End date must be on or after the start date')).toBeInTheDocument();
  });

  it('restores filters from the URL, shows them as removable chips and clears them all', async () => {
    const searchCalls = captureRequests('/events/search', () =>
      HttpResponse.json(page([makeEvent({ name: 'Hamlet', category: 'THEATRE' })])),
    );
    const listCalls = captureRequests('/events', () =>
      HttpResponse.json(page([makeEvent({ name: 'Everything' })])),
    );
    const { user, router } = renderApp('/?category=THEATRE&minPrice=100', { as: customer });

    expect(await screen.findByRole('article', { name: 'Hamlet' })).toBeInTheDocument();
    expect(searchCalls[0]?.get('category')).toBe('THEATRE');
    expect(searchCalls[0]?.get('minPrice')).toBe('100');
    const chips = screen.getByRole('list', { name: 'Active filters' });
    expect(within(chips).getByText('Theatre')).toBeInTheDocument();
    expect(within(chips).getByText('From ₹100')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear all' }));

    expect(await screen.findByRole('article', { name: 'Everything' })).toBeInTheDocument();
    expect(listCalls.length).toBeGreaterThan(0);
    expect(router.state.location.search).toBe('');
  });

  it('explains when no events match and lets the user reset', async () => {
    captureRequests('/events/search');
    renderApp('/?name=zzz', { as: customer });
    expect(await screen.findByText('No events match your filters')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Clear all' }).length).toBeGreaterThan(0);
  });
});
