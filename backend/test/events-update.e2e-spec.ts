import { Prisma, Role } from '@prisma/client';
import request from 'supertest';
import { resetDatabase } from './support/database';
import { createEvent, daysFromNow } from './support/events';
import { createTestApp, TestContext } from './support/test-app';
import { Actor, createActor } from './support/users';

describe('PUT /api/events/:id', () => {
  let ctx: TestContext;
  let admin: Actor;
  let customer: Actor;

  const update = (token: string, id: string, body: object) =>
    request(ctx.app.getHttpServer())
      .put(`/api/events/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);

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

  it('lets an admin update event details', async () => {
    const event = await createEvent(ctx, { code: 'OLD-1', availableSeats: 40 });
    const startsAt = daysFromNow(60).toISOString();

    const response = await update(admin.token, event.id, {
      name: 'Renamed Show',
      venue: 'New Venue',
      category: 'THEATRE',
      startsAt,
      ticketPrice: 99.99,
    }).expect(200);

    expect(response.body).toMatchObject({
      id: event.id,
      code: 'OLD-1',
      name: 'Renamed Show',
      venue: 'New Venue',
      category: 'THEATRE',
      startsAt,
      ticketPrice: '99.99',
      availableSeats: 40,
    });
  });

  it('allows a partial update and keeps the event code when it is resubmitted unchanged', async () => {
    const event = await createEvent(ctx, { code: 'SAME-1', name: 'Before' });

    const response = await update(admin.token, event.id, { code: 'same-1', name: 'After' }).expect(
      200,
    );

    expect(response.body).toMatchObject({ code: 'SAME-1', name: 'After' });
  });

  it('rejects taking another event’s code with 409 EVENT_CODE_TAKEN', async () => {
    await createEvent(ctx, { code: 'TAKEN-1' });
    const event = await createEvent(ctx, { code: 'MINE-1' });

    const response = await update(admin.token, event.id, { code: 'TAKEN-1' }).expect(409);

    expect(response.body.code).toBe('EVENT_CODE_TAKEN');
    await expect(ctx.prisma.event.findUnique({ where: { id: event.id } })).resolves.toMatchObject({
      code: 'MINE-1',
    });
  });

  it('keeps the price already paid on existing bookings when the ticket price changes', async () => {
    const event = await createEvent(ctx, { ticketPrice: '100.00' });
    const booking = await ctx.prisma.booking.create({
      data: {
        userId: customer.user.id,
        eventId: event.id,
        tickets: 2,
        unitPrice: new Prisma.Decimal('100.00'),
        totalPrice: new Prisma.Decimal('200.00'),
      },
    });

    await update(admin.token, event.id, { ticketPrice: 150 }).expect(200);

    const unchanged = await ctx.prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(unchanged.unitPrice.toFixed(2)).toBe('100.00');
    expect(unchanged.totalPrice.toFixed(2)).toBe('200.00');
  });

  it('does not allow overwriting seat availability (use add-seats instead)', async () => {
    const event = await createEvent(ctx, { availableSeats: 10 });

    const response = await update(admin.token, event.id, { availableSeats: 5000 }).expect(400);

    expect(response.body.code).toBe('VALIDATION_FAILED');
    await expect(ctx.prisma.event.findUnique({ where: { id: event.id } })).resolves.toMatchObject({
      availableSeats: 10,
    });
  });

  it.each([
    ['an empty body', {}],
    ['a start time in the past', { startsAt: daysFromNow(-1).toISOString() }],
    ['a negative price', { ticketPrice: -10 }],
    ['an unknown category', { category: 'CIRCUS' }],
  ])('rejects %s with 400', async (_case, body) => {
    const event = await createEvent(ctx);

    const response = await update(admin.token, event.id, body).expect(400);

    expect(response.body.code).toBe('VALIDATION_FAILED');
  });

  it('refuses to modify an event that has already started (409 EVENT_ALREADY_STARTED)', async () => {
    const event = await createEvent(ctx, { startsAt: daysFromNow(-1), name: 'History' });

    const response = await update(admin.token, event.id, { name: 'Rewritten' }).expect(409);

    expect(response.body.code).toBe('EVENT_ALREADY_STARTED');
  });

  it('returns 404 EVENT_NOT_FOUND for unknown and deleted events', async () => {
    const deleted = await createEvent(ctx, { deletedAt: new Date() });

    const unknown = await update(admin.token, '6f1c1c52-9d4e-4f39-8f8a-2f0b1d3c4e5a', {
      name: 'X',
    }).expect(404);
    await update(admin.token, deleted.id, { name: 'X' }).expect(404);

    expect(unknown.body.code).toBe('EVENT_NOT_FOUND');
  });

  it('rejects a malformed event id with 400', async () => {
    await update(admin.token, 'not-a-uuid', { name: 'X' }).expect(400);
  });

  it('forbids customers from updating events', async () => {
    const event = await createEvent(ctx, { name: 'Original' });

    await update(customer.token, event.id, { name: 'Hacked' }).expect(403);

    await expect(ctx.prisma.event.findUnique({ where: { id: event.id } })).resolves.toMatchObject({
      name: 'Original',
    });
  });
});
