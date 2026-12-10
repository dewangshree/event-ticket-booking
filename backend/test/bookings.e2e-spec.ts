import { BookingStatus, Prisma, Role } from '@prisma/client';
import request from 'supertest';
import { Clock } from '../src/common/time/clock';
import { resetDatabase } from './support/database';
import { createEvent, daysFromNow } from './support/events';
import { MutableClock } from './support/mutable-clock';
import { createTestApp, TestContext } from './support/test-app';
import { Actor, createActor } from './support/users';

describe('Bookings API', () => {
  let ctx: TestContext;
  let customer: Actor;
  let otherCustomer: Actor;
  const clock = new MutableClock();

  const book = (token: string, eventId: string, body: unknown) =>
    request(ctx.app.getHttpServer())
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send(body as object);

  const seatsOf = async (eventId: string) =>
    (await ctx.prisma.event.findUniqueOrThrow({ where: { id: eventId } })).availableSeats;

  beforeAll(async () => {
    ctx = await createTestApp((builder) => builder.overrideProvider(Clock).useValue(clock));
  });

  beforeEach(async () => {
    clock.reset();
    jest.restoreAllMocks();
    await resetDatabase(ctx.prisma);
    customer = await createActor(ctx, Role.CUSTOMER);
    otherCustomer = await createActor(ctx, Role.CUSTOMER);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, records the booking and decreases available seats', async () => {
      const event = await createEvent(ctx, {
        name: 'Coldplay',
        ticketPrice: '2500.00',
        availableSeats: 10,
      });

      const response = await book(customer.token, event.id, { tickets: 2 }).expect(201);

      expect(response.body).toEqual({
        id: expect.any(String),
        event: {
          id: event.id,
          code: event.code,
          name: 'Coldplay',
          venue: event.venue,
          category: event.category,
          startsAt: event.startsAt.toISOString(),
        },
        tickets: 2,
        unitPrice: '2500.00',
        totalPrice: '5000.00',
        status: 'CONFIRMED',
        bookedAt: expect.any(String),
        cancelledAt: null,
        canCancel: true,
      });
      await expect(seatsOf(event.id)).resolves.toBe(8);

      const stored = await ctx.prisma.booking.findUniqueOrThrow({
        where: { id: response.body.id },
      });
      expect(stored).toMatchObject({
        userId: customer.user.id,
        eventId: event.id,
        tickets: 2,
        status: BookingStatus.CONFIRMED,
        cancelledAt: null,
      });
      expect(stored.totalPrice.toFixed(2)).toBe('5000.00');
    });

    it('computes the total with exact decimal arithmetic', async () => {
      const event = await createEvent(ctx, { ticketPrice: '33.33' });

      const response = await book(customer.token, event.id, { tickets: 3 }).expect(201);

      expect(response.body).toMatchObject({ unitPrice: '33.33', totalPrice: '99.99' });
    });

    it('takes the price from the event, never from the client', async () => {
      const event = await createEvent(ctx, { ticketPrice: '500.00' });

      await book(customer.token, event.id, { tickets: 1, unitPrice: 1, totalPrice: 1 }).expect(400);

      await expect(ctx.prisma.booking.count()).resolves.toBe(0);
    });

    it('keeps the booked price when the event price later changes', async () => {
      const event = await createEvent(ctx, { ticketPrice: '100.00' });
      const response = await book(customer.token, event.id, { tickets: 2 }).expect(201);

      await ctx.prisma.event.update({
        where: { id: event.id },
        data: { ticketPrice: new Prisma.Decimal('999.00') },
      });

      const stored = await ctx.prisma.booking.findUniqueOrThrow({
        where: { id: response.body.id },
      });
      expect(stored.unitPrice.toFixed(2)).toBe('100.00');
      expect(stored.totalPrice.toFixed(2)).toBe('200.00');
    });

    it('allows booking every remaining seat, after which the event is sold out', async () => {
      const event = await createEvent(ctx, { availableSeats: 3 });

      await book(customer.token, event.id, { tickets: 3 }).expect(201);
      await expect(seatsOf(event.id)).resolves.toBe(0);

      const soldOut = await book(otherCustomer.token, event.id, { tickets: 1 }).expect(409);
      expect(soldOut.body.code).toBe('EVENT_SOLD_OUT');
      await expect(seatsOf(event.id)).resolves.toBe(0);
    });

    it('rejects more tickets than available seats and leaves inventory unchanged', async () => {
      const event = await createEvent(ctx, { availableSeats: 2 });

      const response = await book(customer.token, event.id, { tickets: 3 }).expect(409);

      expect(response.body).toMatchObject({ code: 'INSUFFICIENT_SEATS' });
      expect(response.body.message).toContain('2');
      await expect(seatsOf(event.id)).resolves.toBe(2);
      await expect(ctx.prisma.booking.count()).resolves.toBe(0);
    });

    it.each([
      ['zero tickets', { tickets: 0 }],
      ['negative tickets', { tickets: -2 }],
      ['fractional tickets', { tickets: 1.5 }],
      ['tickets as a string', { tickets: '2' }],
      ['null tickets', { tickets: null }],
      ['a missing ticket count', {}],
    ])('rejects %s with 400 and leaves inventory unchanged', async (_case, body) => {
      const event = await createEvent(ctx, { availableSeats: 5 });

      const response = await book(customer.token, event.id, body).expect(400);

      expect(response.body.code).toBe('VALIDATION_FAILED');
      await expect(seatsOf(event.id)).resolves.toBe(5);
      await expect(ctx.prisma.booking.count()).resolves.toBe(0);
    });

    it('rejects booking an event that has already happened', async () => {
      const event = await createEvent(ctx, { startsAt: daysFromNow(-1), availableSeats: 5 });

      const response = await book(customer.token, event.id, { tickets: 1 }).expect(409);

      expect(response.body.code).toBe('EVENT_ALREADY_STARTED');
      await expect(seatsOf(event.id)).resolves.toBe(5);
    });

    it('accepts a booking up to the last millisecond before the start, not at the start', async () => {
      const startsAt = daysFromNow(3);
      const event = await createEvent(ctx, { startsAt, availableSeats: 5 });

      clock.set(new Date(startsAt.getTime() - 1));
      await book(customer.token, event.id, { tickets: 1 }).expect(201);

      clock.set(startsAt);
      const response = await book(customer.token, event.id, { tickets: 1 }).expect(409);
      expect(response.body.code).toBe('EVENT_ALREADY_STARTED');
      await expect(seatsOf(event.id)).resolves.toBe(4);
    });

    it('returns 404 EVENT_NOT_FOUND for unknown or deleted events', async () => {
      const deleted = await createEvent(ctx, { deletedAt: new Date() });

      const unknown = await book(customer.token, '0b7c6a8e-1d2f-4a3b-9c4d-5e6f7a8b9c0d', {
        tickets: 1,
      }).expect(404);
      await book(customer.token, deleted.id, { tickets: 1 }).expect(404);

      expect(unknown.body.code).toBe('EVENT_NOT_FOUND');
    });

    it('requires authentication', async () => {
      const event = await createEvent(ctx);

      await request(ctx.app.getHttpServer())
        .post(`/api/events/${event.id}/book`)
        .send({ tickets: 1 })
        .expect(401);
    });

    it('rolls back the seat deduction when saving the booking fails', async () => {
      const event = await createEvent(ctx, { availableSeats: 5 });
      failInsideTransaction(ctx, 'booking', 'create');

      await book(customer.token, event.id, { tickets: 2 }).expect(500);

      await expect(seatsOf(event.id)).resolves.toBe(5);
      await expect(ctx.prisma.booking.count()).resolves.toBe(0);
    });
  });

  describe('GET /api/bookings/me', () => {
    const myBookings = (token: string) =>
      request(ctx.app.getHttpServer())
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${token}`);

    it('returns only the caller’s bookings, newest first, including cancelled ones', async () => {
      const event = await createEvent(ctx, { availableSeats: 20 });
      const first = await book(customer.token, event.id, { tickets: 1 }).expect(201);
      const second = await book(customer.token, event.id, { tickets: 2 }).expect(201);
      await book(otherCustomer.token, event.id, { tickets: 4 }).expect(201);
      await ctx.prisma.booking.update({
        where: { id: first.body.id },
        data: { status: BookingStatus.CANCELLED, cancelledAt: new Date() },
      });

      const response = await myBookings(customer.token).expect(200);

      expect(response.body.data.map((b: { id: string }) => b.id)).toEqual([
        second.body.id,
        first.body.id,
      ]);
      expect(response.body.data[1]).toMatchObject({
        status: 'CANCELLED',
        canCancel: false,
        cancelledAt: expect.any(String),
      });
      expect(response.body.meta.total).toBe(2);
    });

    it('marks bookings for events that have started as not cancellable', async () => {
      const past = await createEvent(ctx, { startsAt: daysFromNow(-1) });
      await ctx.prisma.booking.create({
        data: {
          userId: customer.user.id,
          eventId: past.id,
          tickets: 1,
          unitPrice: new Prisma.Decimal('50.00'),
          totalPrice: new Prisma.Decimal('50.00'),
        },
      });

      const response = await myBookings(customer.token).expect(200);

      expect(response.body.data[0]).toMatchObject({ status: 'CONFIRMED', canCancel: false });
    });

    it('returns an empty list for a user without bookings', async () => {
      const response = await myBookings(otherCustomer.token).expect(200);

      expect(response.body.data).toEqual([]);
    });

    it('requires authentication', async () => {
      await request(ctx.app.getHttpServer()).get('/api/bookings/me').expect(401);
    });
  });
});

/**
 * Makes one Prisma model method fail inside the next interactive transaction, to prove
 * that earlier writes in the same transaction are rolled back.
 */
function failInsideTransaction(ctx: TestContext, model: 'booking' | 'event', method: string) {
  const original = ctx.prisma.$transaction.bind(ctx.prisma) as (
    fn: (tx: Prisma.TransactionClient) => Promise<unknown>,
    options?: unknown,
  ) => Promise<unknown>;

  jest.spyOn(ctx.prisma, '$transaction').mockImplementation(((
    fn: (tx: Prisma.TransactionClient) => Promise<unknown>,
    options?: unknown,
  ) =>
    original((tx) => {
      const sabotaged = new Proxy(tx, {
        get(target, property, receiver) {
          const value: unknown = Reflect.get(target, property, receiver);
          if (property !== model) return value;
          return new Proxy(value as object, {
            get(delegate, name, delegateReceiver) {
              if (name === method) {
                return () => Promise.reject(new Error(`Simulated failure in ${model}.${method}`));
              }
              return Reflect.get(delegate, name, delegateReceiver);
            },
          });
        },
      });
      return fn(sabotaged);
    }, options)) as never);
}
