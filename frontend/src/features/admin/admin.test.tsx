import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Event } from '@/lib/api/types';
import { admin, apiError, makeEvent, page } from '@/test/fixtures';
import { renderApp } from '@/test/render';
import { http, HttpResponse, server } from '@/test/server';

const ritviz = makeEvent({
  id: '11111111-1111-4111-8111-111111111111',
  code: 'RITVIZ-PUNE',
  name: 'Ritviz Live in Pune',
  venue: 'Mahalaxmi Lawns, Pune',
  category: 'CONCERT',
  startsAt: '2099-02-14T14:00:00.000Z',
  ticketPrice: '1499.50',
  availableSeats: 120,
});
const soldOut = makeEvent({
  name: 'Sold Out Standup',
  code: 'STANDUP-1',
  availableSeats: 0,
  isSoldOut: true,
  category: 'COMEDY',
});

function serveAdminEvents(events: Event[]) {
  const state = { listReads: 0, searches: [] as URLSearchParams[] };
  server.use(
    http.get('*/api/events', () => {
      state.listReads += 1;
      return HttpResponse.json(page(events));
    }),
    http.get('*/api/events/search', ({ request }) => {
      state.searches.push(new URL(request.url).searchParams);
      return HttpResponse.json(page(events.filter((e) => e.name.toLowerCase().includes('ritviz'))));
    }),
  );
  return state;
}

async function rowFor(name: string) {
  return (await screen.findByRole('cell', { name })).closest('tr') as HTMLTableRowElement;
}

describe('admin event list', () => {
  it('lists events with code, schedule, price, seats and status', async () => {
    serveAdminEvents([ritviz, soldOut]);
    renderApp('/admin/events', { as: admin });

    const table = await screen.findByRole('table', { name: 'Events' });
    const row = await rowFor('Ritviz Live in Pune');
    expect(within(row).getByText('RITVIZ-PUNE')).toBeInTheDocument();
    expect(within(row).getByText('Concert')).toBeInTheDocument();
    expect(within(row).getByText('Mahalaxmi Lawns, Pune')).toBeInTheDocument();
    expect(within(row).getByText('₹1,499.50')).toBeInTheDocument();
    expect(within(row).getByText('120')).toBeInTheDocument();
    expect(within(row).getByText('On sale')).toBeInTheDocument();
    expect(within(await rowFor('Sold Out Standup')).getByText('Sold out')).toBeInTheDocument();
    expect(within(table).getAllByRole('row')).toHaveLength(3);
  });

  it('searches events by name on the server', async () => {
    const state = serveAdminEvents([ritviz, soldOut]);
    const { user } = renderApp('/admin/events', { as: admin });
    await screen.findByRole('table', { name: 'Events' });

    await user.type(screen.getByRole('searchbox', { name: 'Search events' }), 'ritviz');

    await waitFor(() => expect(state.searches.at(-1)?.get('name')).toBe('ritviz'));
    await waitFor(() =>
      expect(screen.queryByRole('cell', { name: 'Sold Out Standup' })).not.toBeInTheDocument(),
    );
  });
});

describe('create event', () => {
  it('validates every field before submitting', async () => {
    const { user } = renderApp('/admin/events/new', { as: admin });
    await user.click(await screen.findByRole('button', { name: 'Create event' }));

    expect(await screen.findByText('Enter an event code')).toBeInTheDocument();
    expect(screen.getByText('Enter the event name')).toBeInTheDocument();
    expect(screen.getByText('Enter the venue')).toBeInTheDocument();
    expect(screen.getByText('Choose a category')).toBeInTheDocument();
    expect(screen.getByText('Choose the date and time')).toBeInTheDocument();
    expect(screen.getByText('Enter the ticket price')).toBeInTheDocument();
    expect(screen.getByText('Enter the number of seats')).toBeInTheDocument();
  });

  it.each([
    ['Event code', 'A!', /3–40 letters, numbers or dashes/],
    ['Ticket price (₹)', '-1', /0 or more/],
    ['Ticket price (₹)', '10.555', /at most 2 decimal places/],
    ['Ticket price (₹)', '1000001', /cannot exceed ₹10,00,000/],
    ['Seats available', '2.5', /whole number of seats/],
  ])('rejects %s = %s', async (label, value, message) => {
    const { user } = renderApp('/admin/events/new', { as: admin });
    await user.type(await screen.findByLabelText(new RegExp(`^${label.replace(/[()₹]/g, '\\$&')}`)), value);
    await user.click(screen.getByRole('button', { name: 'Create event' }));
    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it('rejects a start time in the past', async () => {
    const { user } = renderApp('/admin/events/new', { as: admin });
    await user.type(await screen.findByLabelText(/^Date and time/), '2020-01-01T10:00');
    await user.click(screen.getByRole('button', { name: 'Create event' }));
    expect(await screen.findByText('The event must start in the future')).toBeInTheDocument();
  });

  async function fillValidEvent(user: ReturnType<typeof renderApp>['user']) {
    await user.type(await screen.findByLabelText(/^Event code/), 'jazz-blr-2099');
    await user.type(screen.getByLabelText(/^Event name/), '  Jazz by the Lake ');
    await user.type(screen.getByLabelText(/^Venue\b/), 'Ulsoor Lake, Bengaluru');
    await user.selectOptions(screen.getByLabelText(/^Category/), 'CONCERT');
    await user.type(screen.getByLabelText(/^Date and time/), '2099-03-01T19:30');
    await user.type(screen.getByLabelText(/^Ticket price/), '799.50');
    await user.type(screen.getByLabelText(/^Seats available/), '250');
  }

  it('creates the event with a normalised body and returns to the list', async () => {
    serveAdminEvents([]);
    let body: unknown;
    server.use(
      http.post('*/api/events', async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(makeEvent({ name: 'Jazz by the Lake' }), { status: 201 });
      }),
    );
    const { user, router } = renderApp('/admin/events/new', { as: admin });
    await fillValidEvent(user);
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/events'));
    expect(body).toEqual({
      code: 'JAZZ-BLR-2099',
      name: 'Jazz by the Lake',
      venue: 'Ulsoor Lake, Bengaluru',
      category: 'CONCERT',
      startsAt: '2099-03-01T14:00:00.000Z',
      ticketPrice: 799.5,
      availableSeats: 250,
    });
    expect(await screen.findByText('Event created')).toBeInTheDocument();
  });

  it('shows a duplicate event code next to the code field', async () => {
    server.use(
      http.post('*/api/events', () =>
        HttpResponse.json(apiError(409, 'EVENT_CODE_TAKEN', 'Event code JAZZ-BLR-2099 is already in use'), {
          status: 409,
        }),
      ),
    );
    const { user } = renderApp('/admin/events/new', { as: admin });
    await fillValidEvent(user);
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByText('Event code JAZZ-BLR-2099 is already in use')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Event code/)).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('edit event', () => {
  async function openEdit() {
    serveAdminEvents([ritviz]);
    const view = renderApp('/admin/events', { as: admin });
    const row = await rowFor('Ritviz Live in Pune');
    await view.user.click(within(row).getByRole('button', { name: 'Edit Ritviz Live in Pune' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit event' });
    return { ...view, dialog };
  }

  it('prefills the current details and has no seat field', async () => {
    const { dialog } = await openEdit();
    expect(within(dialog).getByLabelText(/^Event code/)).toHaveValue('RITVIZ-PUNE');
    expect(within(dialog).getByLabelText(/^Event name/)).toHaveValue('Ritviz Live in Pune');
    expect(within(dialog).getByLabelText(/^Category/)).toHaveValue('CONCERT');
    expect(within(dialog).getByLabelText(/^Date and time/)).toHaveValue('2099-02-14T19:30');
    expect(within(dialog).getByLabelText(/^Ticket price/)).toHaveValue('1499.50');
    expect(within(dialog).queryByLabelText(/^Seats available/)).not.toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });

  it('sends only the fields that changed', async () => {
    let body: unknown;
    server.use(
      http.put(`*/api/events/${ritviz.id}`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ ...ritviz, ticketPrice: '1999.00' });
      }),
    );
    const { user, dialog } = await openEdit();
    const price = within(dialog).getByLabelText(/^Ticket price/);
    await user.clear(price);
    await user.type(price, '1999');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Event updated')).toBeInTheDocument();
    expect(body).toEqual({ ticketPrice: 1999 });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit event' })).not.toBeInTheDocument());
  });

  it('shows the saved change even when a table search was still loading during the save', async () => {
    let searches = 0;
    let saved = false;
    let releaseSearch = () => {};
    const searchGate = new Promise<void>((resolve) => (releaseSearch = resolve));
    serveAdminEvents([ritviz]);
    server.use(
      http.get('*/api/events/search', async () => {
        searches += 1;
        const first = searches === 1;
        const snapshot = saved ? { ...ritviz, ticketPrice: '1999.00' } : ritviz;
        if (first) await searchGate; // read before the save, answered after it
        return HttpResponse.json(page([snapshot]));
      }),
      http.put(`*/api/events/${ritviz.id}`, () => {
        saved = true;
        setTimeout(releaseSearch, 150);
        return HttpResponse.json({ ...ritviz, ticketPrice: '1999.00' });
      }),
    );
    const { user } = renderApp('/admin/events', { as: admin });
    const row = await rowFor('Ritviz Live in Pune');
    await user.type(screen.getByRole('searchbox', { name: 'Search events' }), 'Ritviz');
    await waitFor(() => expect(searches).toBe(1)); // the search is now in flight

    await user.click(within(row).getByRole('button', { name: 'Edit Ritviz Live in Pune' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit event' });
    const price = within(dialog).getByLabelText(/^Ticket price/);
    await user.clear(price);
    await user.type(price, '1999');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Event updated')).toBeInTheDocument();
    await waitFor(
      () => expect(within(screen.getByRole('table')).getByText('₹1,999.00')).toBeInTheDocument(),
      {
        timeout: 3000,
      },
    );
  });

  it('maps a duplicate code to the code field', async () => {
    server.use(
      http.put(`*/api/events/${ritviz.id}`, () =>
        HttpResponse.json(apiError(409, 'EVENT_CODE_TAKEN', 'Event code TAKEN-1 is already in use'), {
          status: 409,
        }),
      ),
    );
    const { user, dialog } = await openEdit();
    const code = within(dialog).getByLabelText(/^Event code/);
    await user.clear(code);
    await user.type(code, 'taken-1');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(await within(dialog).findByText('Event code TAKEN-1 is already in use')).toBeInTheDocument();
  });

  it('explains that started events cannot be edited', async () => {
    server.use(
      http.put(`*/api/events/${ritviz.id}`, () =>
        HttpResponse.json(apiError(409, 'EVENT_ALREADY_STARTED', 'Event has already started'), {
          status: 409,
        }),
      ),
    );
    const { user, dialog } = await openEdit();
    const name = within(dialog).getByLabelText(/^Event name/);
    await user.type(name, ' (Live)');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/already started/i);
  });
});

describe('add seats', () => {
  async function openAddSeats() {
    const state = serveAdminEvents([ritviz]);
    const view = renderApp('/admin/events', { as: admin });
    const row = await rowFor('Ritviz Live in Pune');
    await view.user.click(within(row).getByRole('button', { name: 'Add seats to Ritviz Live in Pune' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add seats' });
    return { ...view, dialog, state };
  }

  it.each([
    ['0', 'Add at least 1 seat'],
    ['1.5', 'Enter a whole number of seats'],
    ['abc', 'Enter a whole number of seats'],
  ])('rejects %s', async (value, message) => {
    const { user, dialog } = await openAddSeats();
    await user.type(within(dialog).getByLabelText('Seats to add'), value);
    await user.click(within(dialog).getByRole('button', { name: 'Add seats' }));
    expect(await within(dialog).findByText(message)).toBeInTheDocument();
  });

  it('previews the new total, sends the seat count and refreshes the list', async () => {
    let body: unknown;
    server.use(
      http.post(`*/api/events/${ritviz.id}/add-seats`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ ...ritviz, availableSeats: 170 });
      }),
    );
    const { user, dialog, state } = await openAddSeats();
    expect(within(dialog).getByText('120 seats available now')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Seats to add'), '50');
    expect(within(dialog).getByTestId('seats-preview')).toHaveTextContent('170');

    const readsBefore = state.listReads;
    await user.click(within(dialog).getByRole('button', { name: 'Add seats' }));

    expect(await screen.findByText('Seats added')).toBeInTheDocument();
    expect(body).toEqual({ seats: 50 });
    await waitFor(() => expect(state.listReads).toBeGreaterThan(readsBefore));
  });
});

describe('delete event', () => {
  async function openDelete() {
    const state = serveAdminEvents([ritviz]);
    const view = renderApp('/admin/events', { as: admin });
    const row = await rowFor('Ritviz Live in Pune');
    await view.user.click(within(row).getByRole('button', { name: 'Delete Ritviz Live in Pune' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete this event?' });
    return { ...view, dialog, state };
  }

  it('names the event and deletes it only after confirmation', async () => {
    let deletes = 0;
    server.use(
      http.delete(`*/api/events/${ritviz.id}`, () => {
        deletes += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user, dialog, state } = await openDelete();
    expect(within(dialog).getByText(/Ritviz Live in Pune \(RITVIZ-PUNE\)/)).toBeInTheDocument();
    expect(deletes).toBe(0);

    const readsBefore = state.listReads;
    await user.click(within(dialog).getByRole('button', { name: 'Delete event' }));

    expect(await screen.findByText('Event deleted')).toBeInTheDocument();
    expect(deletes).toBe(1);
    await waitFor(() => expect(state.listReads).toBeGreaterThan(readsBefore));
  });

  it('explains why an event with confirmed bookings cannot be deleted and keeps it listed', async () => {
    server.use(
      http.delete(`*/api/events/${ritviz.id}`, () =>
        HttpResponse.json(apiError(409, 'EVENT_HAS_ACTIVE_BOOKINGS', 'Event has 3 confirmed booking(s)'), {
          status: 409,
        }),
      ),
    );
    const { user, dialog } = await openDelete();
    await user.click(within(dialog).getByRole('button', { name: 'Delete event' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/confirmed bookings/i);
    // The modal hides the page behind it from assistive technology, hence `hidden: true`.
    expect(screen.getByRole('cell', { name: 'Ritviz Live in Pune', hidden: true })).toBeInTheDocument();
  });
});
