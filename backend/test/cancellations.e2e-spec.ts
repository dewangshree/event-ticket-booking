import { BookingStatus, Role } from '@prisma/client';
import request from 'supertest';
import { Clock } from '../src/common/time/clock';
import { resetDatabase } from './support/database';
import { createEvent, daysFromNow } from './support/events';
import { MutableClock } from './support/mutable-clock';
import { createTestApp, TestContext } from './support/test-app';
import { failInsideTransaction } from './support/transactions';
import { Actor, createActor } from './support/users';

describe('POST /api/bookings/:id/cancel', () => {
  let ctx: TestContext;
  let owner: Actor;
  let stranger: Actor;
  let admin: Actor;
  const clock = new MutableClock();

  const http = () => request(ctx.app.getHttpServer());
  const cancel = (token: string, bookingId: string) =>
    http().post(`/api/bookings/${bookingId}/cancel`).set('Authorization', `Bearer ${token}`);
  const seatsOf = async (eventId: string) =>
    (await ctx.prisma.event.findUniqueOrThrow({ where: { id: eventId } })).availableSeats;
  const statusOf = async (bookingId: string) =>
    (await ctx.prisma.booking.findUniqueOrThrow({ where: { id: bookingId } })).status;

  /** Books through the API so the scenario starts from a real, consistent state. */
  async function bookedScenario(tickets = 3, eventOverrides = {}) {
    const event = await createEvent(ctx, {
      availableSeats: 10,
      ticketPrice: '120.00',
      ...eventOverrides,
    });
    const response = await http()
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ tickets })
      .expect(201);
    return { event, bookingId: response.body.id as string };
  }

  beforeAll(async () => {
    ctx = await createTestApp((builder) => builder.overrideProvider(Clock).useValue(clock));
  });

  beforeEach(async () => {
    clock.reset();
    jest.restoreAllMocks();
    await resetDatabase(ctx.prisma);
    owner = await createActor(ctx, Role.CUSTOMER);
    stranger = await createActor(ctx, Role.CUSTOMER);
    admin = await createActor(ctx, Role.ADMIN);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('cancels the booking and returns its tickets to the event', async () => {
    const { event, bookingId } = await bookedScenario(3);
    await expect(seatsOf(event.id)).resolves.toBe(7);

    const response = await cancel(owner.token, bookingId).expect(200);

    expect(response.body).toMatchObject({
      id: bookingId,
      status: 'CANCELLED',
      cancelledAt: expect.any(String),
      canCancel: false,
      tickets: 3,
      unitPrice: '120.00',
      totalPrice: '360.00',
    });
    await expect(seatsOf(event.id)).resolves.toBe(10);
  });

  it('keeps the booking record and its price history instead of deleting it', async () => {
    const { bookingId } = await bookedScenario(2);
    const before = await ctx.prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });

    await cancel(owner.token, bookingId).expect(200);

    const after = await ctx.prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
    expect(after).toMatchObject({
      status: BookingStatus.CANCELLED,
      tickets: before.tickets,
      unitPrice: before.unitPrice,
      totalPrice: before.totalPrice,
      bookedAt: before.bookedAt,
    });
    expect(after.cancelledAt).toBeInstanceOf(Date);
  });

  it('rejects a second cancellation without touching inventory again', async () => {
    const { event, bookingId } = await bookedScenario(3);
    await cancel(owner.token, bookingId).expect(200);

    const response = await cancel(owner.token, bookingId).expect(409);

    expect(response.body.code).toBe('BOOKING_ALREADY_CANCELLED');
    await expect(seatsOf(event.id)).resolves.toBe(10);
  });

  it.each([
    ['another customer', () => stranger],
    ['an admin', () => admin],
  ])('only lets the booking owner cancel (rejects %s with 403)', async (_who, actor) => {
    const { event, bookingId } = await bookedScenario(3);

    const response = await cancel(actor().token, bookingId).expect(403);

    expect(response.body.code).toBe('FORBIDDEN');
    await expect(statusOf(bookingId)).resolves.toBe(BookingStatus.CONFIRMED);
    await expect(seatsOf(event.id)).resolves.toBe(7);
  });

  it('rejects cancellation once the event has started, leaving inventory unchanged', async () => {
    const startsAt = daysFromNow(2);
    const { event, bookingId } = await bookedScenario(3, { startsAt });

    clock.set(startsAt);
    const response = await cancel(owner.token, bookingId).expect(409);

    expect(response.body.code).toBe('EVENT_ALREADY_STARTED');
    await expect(statusOf(bookingId)).resolves.toBe(BookingStatus.CONFIRMED);
    await expect(seatsOf(event.id)).resolves.toBe(7);
  });

  it('allows cancellation up to the last millisecond before the start', async () => {
    const startsAt = daysFromNow(2);
    const { bookingId } = await bookedScenario(1, { startsAt });

    clock.set(new Date(startsAt.getTime() - 1));
    await cancel(owner.token, bookingId).expect(200);
  });

  it('returns 404 BOOKING_NOT_FOUND for an unknown booking and 400 for a malformed id', async () => {
    const response = await cancel(owner.token, '3d6f0a3e-5b1c-4f7e-9a2d-8c4b6e1f0a9d').expect(404);
    await cancel(owner.token, 'nope').expect(400);

    expect(response.body.code).toBe('BOOKING_NOT_FOUND');
  });

  it('requires authentication', async () => {
    const { bookingId } = await bookedScenario(1);

    await http().post(`/api/bookings/${bookingId}/cancel`).expect(401);
  });

  it('rolls back the status change when restoring seats fails', async () => {
    const { event, bookingId } = await bookedScenario(3);
    failInsideTransaction(ctx, 'event', 'update');

    await cancel(owner.token, bookingId).expect(500);

    await expect(statusOf(bookingId)).resolves.toBe(BookingStatus.CONFIRMED);
    await expect(seatsOf(event.id)).resolves.toBe(7);
  });
});
