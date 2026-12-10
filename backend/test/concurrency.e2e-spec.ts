import { BookingStatus, Role } from '@prisma/client';
import request from 'supertest';
import { resetDatabase } from './support/database';
import { createEvent } from './support/events';
import { createTestApp, TestContext } from './support/test-app';
import { Actor, createActor } from './support/users';

/**
 * Fires genuinely parallel HTTP requests (each handled in its own transaction and pooled
 * database connection) and checks inventory invariants afterwards. Correctness comes from
 * PostgreSQL row locking + conditional updates, not from anything inside Node.js.
 */
describe('Concurrency (real PostgreSQL)', () => {
  let ctx: TestContext;
  let admin: Actor;
  let customers: Actor[];

  const http = () => request(ctx.app.getHttpServer());
  const book = (actor: Actor, eventId: string, tickets: number) =>
    http()
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${actor.token}`)
      .send({ tickets });
  const cancel = (actor: Actor, bookingId: string) =>
    http().post(`/api/bookings/${bookingId}/cancel`).set('Authorization', `Bearer ${actor.token}`);
  const statusCounts = (statuses: number[]) =>
    statuses.reduce<Record<number, number>>((acc, s) => ({ ...acc, [s]: (acc[s] ?? 0) + 1 }), {});

  async function inventory(eventId: string) {
    const event = await ctx.prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    const confirmed = await ctx.prisma.booking.aggregate({
      where: { eventId, status: BookingStatus.CONFIRMED },
      _sum: { tickets: true },
    });
    return { seats: event.availableSeats, confirmedTickets: confirmed._sum.tickets ?? 0 };
  }

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    admin = await createActor(ctx, Role.ADMIN);
    customers = await Promise.all(Array.from({ length: 20 }, () => createActor(ctx)));
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('never oversells: 20 simultaneous single-ticket bookings for 5 seats', async () => {
    const event = await createEvent(ctx, { availableSeats: 5 });

    const statuses = (await Promise.all(customers.map((c) => book(c, event.id, 1)))).map(
      (r) => r.status,
    );

    expect(statusCounts(statuses)).toEqual({ 201: 5, 409: 15 });
    await expect(inventory(event.id)).resolves.toEqual({ seats: 0, confirmedTickets: 5 });
  });

  it('never oversells with multi-ticket requests that cannot all fit', async () => {
    const event = await createEvent(ctx, { availableSeats: 10 });

    const responses = await Promise.all(customers.slice(0, 10).map((c) => book(c, event.id, 3)));

    expect(statusCounts(responses.map((r) => r.status))).toEqual({ 201: 3, 409: 7 });
    await expect(inventory(event.id)).resolves.toEqual({ seats: 1, confirmedTickets: 9 });
    await expect(ctx.prisma.booking.count({ where: { eventId: event.id } })).resolves.toBe(3);
  });

  it('restores seats exactly once when the same booking is cancelled 10 times at once', async () => {
    const event = await createEvent(ctx, { availableSeats: 10 });
    const owner = customers[0];
    const booked = await book(owner, event.id, 4).expect(201);

    const statuses = (
      await Promise.all(Array.from({ length: 10 }, () => cancel(owner, booked.body.id)))
    ).map((r) => r.status);

    expect(statusCounts(statuses)).toEqual({ 200: 1, 409: 9 });
    await expect(inventory(event.id)).resolves.toEqual({ seats: 10, confirmedTickets: 0 });
  });

  it('does not lose updates when admins add seats concurrently', async () => {
    const event = await createEvent(ctx, { availableSeats: 0 });

    const statuses = (
      await Promise.all(
        Array.from({ length: 20 }, () =>
          http()
            .post(`/api/events/${event.id}/add-seats`)
            .set('Authorization', `Bearer ${admin.token}`)
            .send({ seats: 5 }),
        ),
      )
    ).map((r) => r.status);

    expect(statusCounts(statuses)).toEqual({ 200: 20 });
    await expect(inventory(event.id)).resolves.toEqual({ seats: 100, confirmedTickets: 0 });
  });

  it('keeps seats + confirmed tickets constant under mixed bookings, cancellations and additions', async () => {
    const initialSeats = 10;
    const event = await createEvent(ctx, { availableSeats: initialSeats });
    const holders = customers.slice(0, 5);
    const existing = await Promise.all(holders.map((c) => book(c, event.id, 1).expect(201)));

    const responses = await Promise.all([
      ...existing.map((r, i) => cancel(holders[i], r.body.id)),
      ...customers.slice(5).map((c) => book(c, event.id, 1)),
      ...Array.from({ length: 3 }, () =>
        http()
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${admin.token}`)
          .send({ seats: 2 }),
      ),
    ]);

    expect(responses.every((r) => [200, 201, 409].includes(r.status))).toBe(true);
    const { seats, confirmedTickets } = await inventory(event.id);
    expect(seats).toBeGreaterThanOrEqual(0);
    expect(seats + confirmedTickets).toBe(initialSeats + 3 * 2);
  });

  it('never lets a booking and a deletion of the same event both succeed', async () => {
    for (let round = 0; round < 10; round += 1) {
      const event = await createEvent(ctx, { availableSeats: 5 });

      const [booking, deletion] = await Promise.all([
        book(customers[round], event.id, 1),
        http().delete(`/api/events/${event.id}`).set('Authorization', `Bearer ${admin.token}`),
      ]);

      const stored = await ctx.prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      const confirmed = await ctx.prisma.booking.count({
        where: { eventId: event.id, status: BookingStatus.CONFIRMED },
      });
      if (deletion.status === 204) {
        expect(booking.status).toBe(404);
        expect(confirmed).toBe(0);
        expect(stored.deletedAt).not.toBeNull();
      } else {
        expect([booking.status, deletion.status]).toEqual([201, 409]);
        expect(confirmed).toBe(1);
        expect(stored.deletedAt).toBeNull();
      }
    }
  });
});
