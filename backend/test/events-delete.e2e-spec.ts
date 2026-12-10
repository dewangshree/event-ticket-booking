import { BookingStatus, Prisma, Role } from '@prisma/client';
import request from 'supertest';
import { resetDatabase } from './support/database';
import { createEvent } from './support/events';
import { createTestApp, TestContext } from './support/test-app';
import { Actor, createActor } from './support/users';

describe('DELETE /api/events/:id', () => {
  let ctx: TestContext;
  let admin: Actor;
  let customer: Actor;

  const http = () => request(ctx.app.getHttpServer());
  const remove = (token: string, eventId: string) =>
    http().delete(`/api/events/${eventId}`).set('Authorization', `Bearer ${token}`);

  const addBooking = (eventId: string, status: BookingStatus) =>
    ctx.prisma.booking.create({
      data: {
        userId: customer.user.id,
        eventId,
        tickets: 1,
        unitPrice: new Prisma.Decimal('10.00'),
        totalPrice: new Prisma.Decimal('10.00'),
        status,
        cancelledAt: status === BookingStatus.CANCELLED ? new Date() : null,
      },
    });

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

  it('removes an event without bookings from listings (204) but keeps the row', async () => {
    const event = await createEvent(ctx);

    await remove(admin.token, event.id).expect(204);

    const listing = await http()
      .get('/api/events')
      .set('Authorization', `Bearer ${customer.token}`)
      .expect(200);
    expect(listing.body.data).toEqual([]);
    const stored = await ctx.prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(stored.deletedAt).toBeInstanceOf(Date);
  });

  it('preserves cancelled booking history of a deleted event', async () => {
    const event = await createEvent(ctx);
    const booking = await addBooking(event.id, BookingStatus.CANCELLED);

    await remove(admin.token, event.id).expect(204);

    const history = await http()
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${customer.token}`)
      .expect(200);
    expect(history.body.data).toEqual([
      expect.objectContaining({ id: booking.id, status: 'CANCELLED' }),
    ]);
  });

  it('refuses to delete an event that still has confirmed bookings (409)', async () => {
    const event = await createEvent(ctx);
    await addBooking(event.id, BookingStatus.CONFIRMED);

    const response = await remove(admin.token, event.id).expect(409);

    expect(response.body.code).toBe('EVENT_HAS_ACTIVE_BOOKINGS');
    const stored = await ctx.prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(stored.deletedAt).toBeNull();
  });

  it('makes a deleted event unavailable for booking and updates', async () => {
    const event = await createEvent(ctx);
    await remove(admin.token, event.id).expect(204);

    await http()
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ tickets: 1 })
      .expect(404);
    await http()
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Back again' })
      .expect(404);
  });

  it('returns 404 for an already deleted or unknown event and 400 for a malformed id', async () => {
    const event = await createEvent(ctx);
    await remove(admin.token, event.id).expect(204);

    const again = await remove(admin.token, event.id).expect(404);
    await remove(admin.token, 'e3b0c442-98fc-4c14-9afb-f4c8996fb924').expect(404);
    await remove(admin.token, '123').expect(400);

    expect(again.body.code).toBe('EVENT_NOT_FOUND');
  });

  it('forbids customers from deleting events', async () => {
    const event = await createEvent(ctx);

    await remove(customer.token, event.id).expect(403);

    const stored = await ctx.prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(stored.deletedAt).toBeNull();
  });
});
