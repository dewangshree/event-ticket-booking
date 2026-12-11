import { act, screen, waitFor, within } from '@testing-library/react';
import { focusManager } from '@tanstack/react-query';
import { delay } from 'msw';
import { describe, expect, it } from 'vitest';
import type { Booking } from '@/lib/api/types';
import { apiError, customer, makeBooking, page } from '@/test/fixtures';
import { renderApp } from '@/test/render';
import { http, HttpResponse, server } from '@/test/server';

function serveBookings(initial: Booking[]) {
  const state = { bookings: initial, reads: 0 };
  server.use(
    http.get('*/api/bookings/me', () => {
      state.reads += 1;
      return HttpResponse.json(page(state.bookings));
    }),
  );
  return state;
}

const confirmed = makeBooking({
  id: '9f8e7d6c-0000-4000-8000-000000000001',
  event: {
    id: 'e1',
    code: 'RITVIZ-PUNE',
    name: 'Ritviz Live in Pune',
    venue: 'Mahalaxmi Lawns, Pune',
    category: 'CONCERT',
    startsAt: '2099-02-14T14:00:00.000Z',
  },
  tickets: 3,
  unitPrice: '1499.50',
  totalPrice: '4498.50',
  status: 'CONFIRMED',
  canCancel: true,
});

const cancelled = makeBooking({
  event: { ...confirmed.event, id: 'e2', name: 'Cancelled Comedy Night', category: 'COMEDY' },
  status: 'CANCELLED',
  cancelledAt: '2026-12-10T12:00:00.000Z',
  canCancel: false,
});

const started = makeBooking({
  event: {
    ...confirmed.event,
    id: 'e3',
    name: 'Started Match',
    category: 'SPORTS',
    startsAt: '2026-01-01T10:00:00.000Z',
  },
  status: 'CONFIRMED',
  canCancel: false,
});

describe('my bookings', () => {
  it('lists each booking with its event, tickets, prices paid, reference and status', async () => {
    serveBookings([confirmed]);
    renderApp('/bookings', { as: customer });

    const item = await screen.findByRole('article', { name: 'Ritviz Live in Pune' });
    expect(within(item).getByText('Concert')).toBeInTheDocument();
    expect(within(item).getByText('Mahalaxmi Lawns, Pune')).toBeInTheDocument();
    expect(within(item).getByText('3 tickets')).toBeInTheDocument();
    expect(within(item).getByText('₹1,499.50 each')).toBeInTheDocument();
    expect(within(item).getByText('₹4,498.50')).toBeInTheDocument();
    expect(within(item).getByText('9F8E7D6C')).toBeInTheDocument();
    expect(within(item).getByText('Confirmed')).toBeInTheDocument();
    expect(within(item).getByText(/booked/i)).toBeInTheDocument();
  });

  it('offers cancellation only where the backend allows it', async () => {
    serveBookings([confirmed, cancelled, started]);
    renderApp('/bookings', { as: customer });

    const ok = await screen.findByRole('article', { name: 'Ritviz Live in Pune' });
    expect(within(ok).getByRole('button', { name: 'Cancel booking' })).toBeInTheDocument();

    const gone = screen.getByRole('article', { name: 'Cancelled Comedy Night' });
    expect(within(gone).getByText('Cancelled')).toBeInTheDocument();
    expect(within(gone).queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();

    const past = screen.getByRole('article', { name: 'Started Match' });
    expect(within(past).queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
    expect(within(past).getByText(/can no longer be cancelled/i)).toBeInTheDocument();
  });

  it('filters by status', async () => {
    serveBookings([confirmed, cancelled]);
    const { user } = renderApp('/bookings', { as: customer });
    await screen.findByRole('article', { name: 'Ritviz Live in Pune' });

    await user.click(screen.getByRole('button', { name: /^Cancelled/ }));
    expect(screen.queryByRole('article', { name: 'Ritviz Live in Pune' })).not.toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Cancelled Comedy Night' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Confirmed/ }));
    expect(screen.getByRole('article', { name: 'Ritviz Live in Pune' })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Cancelled Comedy Night' })).not.toBeInTheDocument();
  });

  it('cancels after confirmation and updates only once the server agrees', async () => {
    const state = serveBookings([confirmed]);
    let posts = 0;
    server.use(
      http.post(`*/api/bookings/${confirmed.id}/cancel`, async () => {
        posts += 1;
        await delay(150);
        const result: Booking = {
          ...confirmed,
          status: 'CANCELLED',
          cancelledAt: '2026-12-11T10:00:00.000Z',
          canCancel: false,
        };
        state.bookings = [result];
        return HttpResponse.json(result);
      }),
    );
    const { user } = renderApp('/bookings', { as: customer });
    const item = await screen.findByRole('article', { name: 'Ritviz Live in Pune' });

    await user.click(within(item).getByRole('button', { name: 'Cancel booking' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Cancel this booking?' });
    expect(within(dialog).getByText(/3 tickets for Ritviz Live in Pune/)).toBeInTheDocument();

    const confirm = within(dialog).getByRole('button', { name: 'Yes, cancel booking' });
    await user.click(confirm);
    await user.click(confirm);

    // Still confirmed while the request is in flight: nothing is optimistic.
    expect(within(item).getByText('Confirmed')).toBeInTheDocument();

    expect(await screen.findByText('Booking cancelled')).toBeInTheDocument();
    await waitFor(() =>
      expect(
        within(screen.getByRole('article', { name: 'Ritviz Live in Pune' })).getByText('Cancelled'),
      ).toBeInTheDocument(),
    );
    expect(posts).toBe(1);
    expect(state.reads).toBeGreaterThan(1);
  });

  it.each([
    ['BOOKING_ALREADY_CANCELLED', 409, 'Booking is already cancelled', /already been cancelled/i],
    ['EVENT_ALREADY_STARTED', 409, 'Event has already started', /event has already started/i],
    ['FORBIDDEN', 403, 'You can only cancel your own bookings', /only cancel your own bookings/i],
  ])('explains a %s rejection', async (code, status, message, expected) => {
    serveBookings([confirmed]);
    server.use(
      http.post(`*/api/bookings/${confirmed.id}/cancel`, () =>
        HttpResponse.json(apiError(status, code, message), { status }),
      ),
    );
    const { user } = renderApp('/bookings', { as: customer });
    const item = await screen.findByRole('article', { name: 'Ritviz Live in Pune' });

    await user.click(within(item).getByRole('button', { name: 'Cancel booking' }));
    await user.click(await screen.findByRole('button', { name: 'Yes, cancel booking' }));

    expect(await screen.findByText(expected)).toBeInTheDocument();
  });

  it('shows a cancellation made in another browser as soon as this window is focused again', async () => {
    const state = serveBookings([confirmed]);
    renderApp('/bookings', { as: customer });
    const item = await screen.findByRole('article', { name: 'Ritviz Live in Pune' });
    expect(within(item).getByText('Confirmed')).toBeInTheDocument();

    // The same customer cancels this booking from another browser.
    state.bookings = [
      { ...confirmed, status: 'CANCELLED', cancelledAt: '2026-12-11T10:00:00.000Z', canCancel: false },
    ];
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });

    const updated = await screen.findByRole('article', { name: 'Ritviz Live in Pune' });
    await waitFor(() => expect(within(updated).getByText('Cancelled')).toBeInTheDocument());
    expect(within(updated).queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
    act(() => focusManager.setFocused(undefined));
  });

  it('picks up a change made in another browser within a few seconds, without any refresh', async () => {
    const state = serveBookings([confirmed]);
    renderApp('/bookings', { as: customer });
    const item = await screen.findByRole('article', { name: 'Ritviz Live in Pune' });
    expect(within(item).getByText('Confirmed')).toBeInTheDocument();

    state.bookings = [
      { ...confirmed, status: 'CANCELLED', cancelledAt: '2026-12-11T10:00:00.000Z', canCancel: false },
    ];

    await waitFor(
      () =>
        expect(
          within(screen.getByRole('article', { name: 'Ritviz Live in Pune' })).getByText('Cancelled'),
        ).toBeInTheDocument(),
      {
        timeout: 7_000,
      },
    );
  }, 10_000);

  it('guides new customers back to discovery when there are no bookings', async () => {
    serveBookings([]);
    renderApp('/bookings', { as: customer });
    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/');
  });

  it('offers a retry when bookings cannot be loaded', async () => {
    let reads = 0;
    server.use(
      http.get('*/api/bookings/me', () => {
        reads += 1;
        return reads === 1
          ? HttpResponse.json(apiError(503, 'SERVICE_UNAVAILABLE', 'Service temporarily unavailable'), {
              status: 503,
            })
          : HttpResponse.json(page([confirmed]));
      }),
    );
    const { user } = renderApp('/bookings', { as: customer });
    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('article', { name: 'Ritviz Live in Pune' })).toBeInTheDocument();
  });
});
