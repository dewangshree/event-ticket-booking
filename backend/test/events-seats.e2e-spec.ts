import { Prisma, Role } from '@prisma/client';
import request from 'supertest';
import { resetDatabase } from './support/database';
import { createEvent, daysFromNow } from './support/events';
import { createTestApp, TestContext } from './support/test-app';
import { Actor, createActor } from './support/users';

describe('POST /api/events/:id/add-seats', () => {
  let ctx: TestContext;
  let admin: Actor;
  let customer: Actor;

  const addSeats = (token: string, eventId: string, body: unknown) =>
    request(ctx.app.getHttpServer())
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${token}`)
      .send(body as object);
  const seatsOf = async (eventId: string) =>
    (await ctx.prisma.event.findUniqueOrThrow({ where: { id: eventId } })).availableSeats;

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.prisma);
    admin = await createActor(ctx, Role.ADMIN);
    customer = await createActor(ctx, Role.CUSTOMER);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('increases available seats and returns the updated event', async () => {
    const event = await createEvent(ctx, { availableSeats: 10 });

    const response = await addSeats(admin.token, event.id, { seats: 50 }).expect(200);

    expect(response.body).toMatchObject({ id: event.id, availableSeats: 60, isSoldOut: false });
    await expect(seatsOf(event.id)).resolves.toBe(60);
  });

  it('re-opens a sold-out event for booking', async () => {
    const event = await createEvent(ctx, { availableSeats: 0 });
    await addSeats(admin.token, event.id, { seats: 5 }).expect(200);

    await request(ctx.app.getHttpServer())
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ tickets: 5 })
      .expect(201);
  });

  it('does not alter existing bookings', async () => {
    const event = await createEvent(ctx, { availableSeats: 10 });
    const booking = await ctx.prisma.booking.create({
      data: {
        userId: customer.user.id,
        eventId: event.id,
        tickets: 2,
        unitPrice: new Prisma.Decimal('50.00'),
        totalPrice: new Prisma.Decimal('100.00'),
      },
    });

    await addSeats(admin.token, event.id, { seats: 5 }).expect(200);

    await expect(ctx.prisma.booking.findUnique({ where: { id: booking.id } })).resolves.toEqual(
      booking,
    );
  });

  it('forbids customers from adding seats', async () => {
    const event = await createEvent(ctx, { availableSeats: 10 });

    await addSeats(customer.token, event.id, { seats: 50 }).expect(403);

    await expect(seatsOf(event.id)).resolves.toBe(10);
  });

  it('requires authentication', async () => {
    const event = await createEvent(ctx);

    await request(ctx.app.getHttpServer())
      .post(`/api/events/${event.id}/add-seats`)
      .send({ seats: 5 })
      .expect(401);
  });

  it.each([
    ['zero', { seats: 0 }],
    ['a negative number', { seats: -5 }],
    ['a decimal', { seats: 2.5 }],
    ['a string', { seats: '10' }],
    ['a missing value', {}],
    ['an unexpected property', { seats: 5, availableSeats: 1 }],
  ])('rejects %s with 400 and leaves seats unchanged', async (_case, body) => {
    const event = await createEvent(ctx, { availableSeats: 10 });

    const response = await addSeats(admin.token, event.id, body).expect(400);

    expect(response.body.code).toBe('VALIDATION_FAILED');
    await expect(seatsOf(event.id)).resolves.toBe(10);
  });

  it('returns 404 EVENT_NOT_FOUND for unknown or deleted events', async () => {
    const deleted = await createEvent(ctx, { deletedAt: new Date() });

    const unknown = await addSeats(admin.token, '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d', {
      seats: 5,
    }).expect(404);
    await addSeats(admin.token, deleted.id, { seats: 5 }).expect(404);

    expect(unknown.body.code).toBe('EVENT_NOT_FOUND');
  });

  it('refuses to add seats to an event that has already started', async () => {
    const event = await createEvent(ctx, { startsAt: daysFromNow(-1), availableSeats: 0 });

    const response = await addSeats(admin.token, event.id, { seats: 5 }).expect(409);

    expect(response.body.code).toBe('EVENT_ALREADY_STARTED');
    await expect(seatsOf(event.id)).resolves.toBe(0);
  });
});
