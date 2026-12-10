import { Role } from '@prisma/client';
import request from 'supertest';
import { resetDatabase } from './support/database';
import { createEvent, daysFromNow, eventPayload } from './support/events';
import { createTestApp, TestContext } from './support/test-app';
import { Actor, createActor } from './support/users';

describe('Events API', () => {
  let ctx: TestContext;
  let admin: Actor;
  let customer: Actor;
  const http = () => request(ctx.app.getHttpServer());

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

  describe('POST /api/events', () => {
    const create = (token: string, body: object) =>
      http().post('/api/events').set('Authorization', `Bearer ${token}`).send(body);

    it('lets an admin create an event and returns it', async () => {
      const payload = eventPayload({ code: 'arijit-mum-2027' });

      const response = await create(admin.token, payload).expect(201);

      expect(response.body).toEqual({
        id: expect.any(String),
        code: 'ARIJIT-MUM-2027',
        name: 'Arijit Singh Live',
        venue: 'NSCI Dome, Mumbai',
        category: 'CONCERT',
        startsAt: payload.startsAt,
        ticketPrice: '1499.50',
        availableSeats: 500,
        isSoldOut: false,
        hasStarted: false,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
      await expect(ctx.prisma.event.count()).resolves.toBe(1);
    });

    it('forbids customers from creating events', async () => {
      const response = await create(customer.token, eventPayload()).expect(403);

      expect(response.body.code).toBe('FORBIDDEN');
      await expect(ctx.prisma.event.count()).resolves.toBe(0);
    });

    it('requires authentication', async () => {
      await http().post('/api/events').send(eventPayload()).expect(401);
    });

    it.each([
      ['missing code', { code: undefined }],
      ['code with spaces', { code: 'BAD CODE' }],
      ['missing name', { name: undefined }],
      ['missing venue', { venue: undefined }],
      ['unknown category', { category: 'OPERA_ON_ICE' }],
      ['invalid date', { startsAt: 'next friday' }],
      ['date in the past', { startsAt: daysFromNow(-1).toISOString() }],
      ['negative price', { ticketPrice: -1 }],
      ['price with more than 2 decimals', { ticketPrice: 10.555 }],
      ['price as text', { ticketPrice: 'ten' }],
      ['negative seats', { availableSeats: -5 }],
      ['fractional seats', { availableSeats: 10.5 }],
      ['unexpected property', { organiserFee: 10 }],
    ])('rejects %s with 400', async (_case, overrides) => {
      const response = await create(admin.token, eventPayload(overrides)).expect(400);

      expect(response.body.code).toBe('VALIDATION_FAILED');
      await expect(ctx.prisma.event.count()).resolves.toBe(0);
    });

    it('accepts a free event with zero seats initially', async () => {
      await create(admin.token, eventPayload({ ticketPrice: 0, availableSeats: 0 })).expect(201);
    });

    it('rejects a duplicate event code (case-insensitive) with 409 EVENT_CODE_TAKEN', async () => {
      await create(admin.token, eventPayload({ code: 'DUP-1' })).expect(201);

      const response = await create(admin.token, eventPayload({ code: 'dup-1' })).expect(409);

      expect(response.body.code).toBe('EVENT_CODE_TAKEN');
      await expect(ctx.prisma.event.count()).resolves.toBe(1);
    });

    it('lets exactly one of several concurrent creations with the same code succeed', async () => {
      const statuses = await Promise.all(
        Array.from({ length: 6 }, () =>
          create(admin.token, eventPayload({ code: 'RACE-1' })).then((r) => r.status),
        ),
      );

      expect(statuses.filter((s) => s === 201)).toHaveLength(1);
      expect(statuses.filter((s) => s === 409)).toHaveLength(5);
      await expect(ctx.prisma.event.count({ where: { code: 'RACE-1' } })).resolves.toBe(1);
    });
  });

  describe('GET /api/events', () => {
    const list = (token: string, query = '') =>
      http().get(`/api/events${query}`).set('Authorization', `Bearer ${token}`);

    it('lists only upcoming events, soonest first, including sold-out ones', async () => {
      const later = await createEvent(ctx, { startsAt: daysFromNow(20), name: 'Later' });
      const soldOut = await createEvent(ctx, { startsAt: daysFromNow(5), availableSeats: 0 });
      await createEvent(ctx, { startsAt: daysFromNow(-2), name: 'Already happened' });

      const response = await list(customer.token).expect(200);

      expect(response.body.data.map((e: { id: string }) => e.id)).toEqual([soldOut.id, later.id]);
      expect(response.body.data[0]).toMatchObject({ isSoldOut: true, availableSeats: 0 });
      expect(response.body.meta).toEqual({ page: 1, pageSize: 20, total: 2, totalPages: 1 });
    });

    it('excludes deleted events', async () => {
      await createEvent(ctx, { deletedAt: new Date() });

      const response = await list(customer.token).expect(200);

      expect(response.body.data).toEqual([]);
      expect(response.body.meta.total).toBe(0);
    });

    it('supports pagination', async () => {
      for (let day = 1; day <= 5; day += 1) await createEvent(ctx, { startsAt: daysFromNow(day) });

      const response = await list(customer.token, '?page=2&pageSize=2').expect(200);

      expect(response.body.data).toHaveLength(2);
      expect(response.body.meta).toEqual({ page: 2, pageSize: 2, total: 5, totalPages: 3 });
    });

    it.each(['?page=0', '?pageSize=101', '?page=abc'])(
      'rejects invalid pagination %s',
      async (q) => {
        await list(customer.token, q).expect(400);
      },
    );

    it('requires authentication', async () => {
      await http().get('/api/events').expect(401);
    });
  });
});
