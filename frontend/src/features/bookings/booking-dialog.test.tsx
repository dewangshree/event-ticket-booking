import { screen, waitFor, within } from '@testing-library/react';
import { delay } from 'msw';
import { describe, expect, it } from 'vitest';
import type { Event } from '@/lib/api/types';
import { apiError, customer, makeBooking, makeEvent, page } from '@/test/fixtures';
import { renderApp } from '@/test/render';
import { http, HttpResponse, server } from '@/test/server';

function serveEvents(...events: Event[]) {
  const calls = { count: 0 };
  server.use(
    http.get('*/api/events', () => {
      calls.count += 1;
      return HttpResponse.json(page(events));
    }),
  );
  return calls;
}

async function openBooking(event: Event) {
  const view = renderApp('/', { as: customer });
  const card = await screen.findByRole('article', { name: event.name });
  await view.user.click(within(card).getByRole('button', { name: 'Book tickets' }));
  const dialog = await screen.findByRole('dialog', { name: 'Book tickets' });
  return { ...view, dialog };
}

describe('booking dialog', () => {
  it('summarises the event and prices one ticket by default', async () => {
    const event = makeEvent({
      name: 'Jazz Night',
      venue: 'Blue Frog, Mumbai',
      ticketPrice: '1499.50',
      availableSeats: 42,
    });
    serveEvents(event);
    const { dialog } = await openBooking(event);

    expect(within(dialog).getByText('Jazz Night')).toBeInTheDocument();
    expect(within(dialog).getByText('Blue Frog, Mumbai')).toBeInTheDocument();
    expect(within(dialog).getByText('42 seats available')).toBeInTheDocument();
    expect(within(dialog).getByText('₹1,499.50 per ticket')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Number of tickets')).toHaveValue('1');
    expect(within(dialog).getByTestId('booking-total')).toHaveTextContent('₹1,499.50');
  });

  it('computes the total exactly as tickets change', async () => {
    const event = makeEvent({ name: 'Ten Paise Show', ticketPrice: '0.10', availableSeats: 10 });
    serveEvents(event);
    const { user, dialog } = await openBooking(event);

    await user.click(within(dialog).getByRole('button', { name: 'Increase tickets' }));
    await user.click(within(dialog).getByRole('button', { name: 'Increase tickets' }));

    expect(within(dialog).getByLabelText('Number of tickets')).toHaveValue('3');
    // 0.1 * 3 would be 0.30000000000000004 in floating point.
    expect(within(dialog).getByTestId('booking-total')).toHaveTextContent('₹0.30');
  });

  it.each([
    ['0', 'Choose at least 1 ticket'],
    ['1.5', 'Enter a whole number of tickets'],
    ['-2', 'Enter a whole number of tickets'],
    ['abc', 'Enter a whole number of tickets'],
    ['6', 'Only 5 seats are available'],
  ])('rejects %s tickets', async (value, message) => {
    const event = makeEvent({ name: 'Small Room', availableSeats: 5 });
    serveEvents(event);
    const { user, dialog } = await openBooking(event);
    const input = within(dialog).getByLabelText('Number of tickets');

    await user.clear(input);
    await user.type(input, value);

    expect(await within(dialog).findByText(message)).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(within(dialog).getByRole('button', { name: 'Confirm booking' })).toBeDisabled();
  });

  it('books only the ticket count, confirms with the backend result and refreshes availability', async () => {
    const event = makeEvent({ name: 'Comedy Hour', ticketPrice: '1499.50', availableSeats: 20 });
    const eventCalls = serveEvents(event);
    let body: unknown;
    server.use(
      http.post(`*/api/events/${event.id}/book`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(
          makeBooking({
            id: 'a1b2c3d4-0000-4000-8000-000000000001',
            tickets: 2,
            unitPrice: '1499.50',
            totalPrice: '2999.00',
          }),
          { status: 201 },
        );
      }),
    );
    const { user, dialog } = await openBooking(event);
    const callsBefore = eventCalls.count;

    await user.click(within(dialog).getByRole('button', { name: 'Increase tickets' }));
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    expect(await within(dialog).findByRole('heading', { name: 'Booking confirmed' })).toBeInTheDocument();
    expect(body).toEqual({ tickets: 2 });
    expect(within(dialog).getByText('₹2,999.00')).toBeInTheDocument();
    expect(within(dialog).getByText('A1B2C3D4')).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'View my bookings' })).toHaveAttribute(
      'href',
      '/bookings',
    );
    await waitFor(() => expect(eventCalls.count).toBeGreaterThan(callsBefore));
  });

  it('sends one booking even if the button is pressed repeatedly', async () => {
    const event = makeEvent({ name: 'Busy Gig' });
    serveEvents(event);
    let posts = 0;
    server.use(
      http.post(`*/api/events/${event.id}/book`, async () => {
        posts += 1;
        await delay(150);
        return HttpResponse.json(makeBooking(), { status: 201 });
      }),
    );
    const { user, dialog } = await openBooking(event);
    const confirm = within(dialog).getByRole('button', { name: 'Confirm booking' });

    await user.click(confirm);
    await user.click(confirm);
    await user.click(confirm);

    expect(await within(dialog).findByRole('heading', { name: 'Booking confirmed' })).toBeInTheDocument();
    expect(posts).toBe(1);
  });

  it('shows insufficient seats next to the quantity and keeps the input', async () => {
    const event = makeEvent({ name: 'Last Few', availableSeats: 5 });
    serveEvents(event);
    server.use(
      http.post(`*/api/events/${event.id}/book`, () =>
        HttpResponse.json(apiError(409, 'INSUFFICIENT_SEATS', 'Only 2 seat(s) available, 4 requested'), {
          status: 409,
        }),
      ),
    );
    const { user, dialog } = await openBooking(event);
    const input = within(dialog).getByLabelText('Number of tickets');
    await user.clear(input);
    await user.type(input, '4');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    expect(await within(dialog).findByText('Only 2 seat(s) available, 4 requested')).toBeInTheDocument();
    expect(input).toHaveValue('4');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it.each([
    ['EVENT_SOLD_OUT', 'Event is sold out', /sold out/i],
    ['EVENT_ALREADY_STARTED', 'Event has already started', /booking has closed/i],
  ])('explains %s from the backend', async (code, message, expected) => {
    const event = makeEvent({ name: 'Edge Case Event' });
    serveEvents(event);
    server.use(
      http.post(`*/api/events/${event.id}/book`, () =>
        HttpResponse.json(apiError(409, code, message), { status: 409 }),
      ),
    );
    const { user, dialog } = await openBooking(event);
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(expected);
  });

  it('does not retry after a lost response and tells the user to check their bookings', async () => {
    const event = makeEvent({ name: 'Flaky Network' });
    serveEvents(event);
    let posts = 0;
    server.use(
      http.post(`*/api/events/${event.id}/book`, () => {
        posts += 1;
        return HttpResponse.error();
      }),
    );
    const { user, dialog } = await openBooking(event);
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    const alert = await within(dialog).findByRole('alert');
    expect(alert).toHaveTextContent(/could not confirm whether your booking went through/i);
    expect(within(alert).getByRole('link', { name: /my bookings/i })).toHaveAttribute('href', '/bookings');
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(posts).toBe(1);
  });

  it('keeps the quantity when the service is temporarily unavailable', async () => {
    const event = makeEvent({ name: 'Busy Database' });
    serveEvents(event);
    server.use(
      http.post(`*/api/events/${event.id}/book`, () =>
        HttpResponse.json(apiError(503, 'SERVICE_UNAVAILABLE', 'Service temporarily unavailable'), {
          status: 503,
        }),
      ),
    );
    const { user, dialog } = await openBooking(event);
    await user.click(within(dialog).getByRole('button', { name: 'Increase tickets' }));
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Service temporarily unavailable');
    expect(within(dialog).getByLabelText('Number of tickets')).toHaveValue('2');
    expect(within(dialog).getByRole('button', { name: 'Confirm booking' })).toBeEnabled();
  });
});
