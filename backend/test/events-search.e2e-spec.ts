import { EventCategory, Role } from '@prisma/client';
import request from 'supertest';
import { resetDatabase } from './support/database';
import { createEvent, daysFromNow } from './support/events';
import { createTestApp, TestContext } from './support/test-app';
import { Actor, createActor } from './support/users';

describe('GET /api/events/search', () => {
  let ctx: TestContext;
  let customer: Actor;
  const ids = {} as Record<'rock' | 'jazz' | 'cricket' | 'devconf', string>;

  const search = (query: string) =>
    request(ctx.app.getHttpServer())
      .get(`/api/events/search${query}`)
      .set('Authorization', `Bearer ${customer.token}`);

  const idsOf = (body: { data: { id: string }[] }) => body.data.map((event) => event.id);

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    customer = await createActor(ctx, Role.CUSTOMER);

    ids.rock = (
      await createEvent(ctx, {
        name: 'Rock Night',
        venue: 'Phoenix Arena, Pune',
        category: EventCategory.CONCERT,
        startsAt: daysFromNow(10),
        ticketPrice: '1500.00',
      })
    ).id;
    ids.jazz = (
      await createEvent(ctx, {
        name: 'Jazz by the Bay',
        venue: 'Blue Frog, Mumbai',
        category: EventCategory.CONCERT,
        startsAt: daysFromNow(20),
        ticketPrice: '800.00',
      })
    ).id;
    ids.cricket = (
      await createEvent(ctx, {
        name: 'T20 Final',
        venue: 'Wankhede Stadium, Mumbai',
        category: EventCategory.SPORTS,
        startsAt: daysFromNow(30),
        ticketPrice: '2500.00',
        availableSeats: 0,
      })
    ).id;
    ids.devconf = (
      await createEvent(ctx, {
        name: 'DevConf India',
        venue: 'Phoenix Arena, Pune',
        category: EventCategory.CONFERENCE,
        startsAt: daysFromNow(40),
        ticketPrice: '0.00',
      })
    ).id;
    await createEvent(ctx, { name: 'Rock Night (last year)', startsAt: daysFromNow(-100) });
    await createEvent(ctx, { name: 'Rock Night (cancelled)', deletedAt: new Date() });
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('returns all upcoming events when no filters are given', async () => {
    const response = await search('').expect(200);

    expect(idsOf(response.body)).toEqual([ids.rock, ids.jazz, ids.cricket, ids.devconf]);
  });

  it('matches the name case-insensitively and ignores past and deleted events', async () => {
    const response = await search('?name=ROCK').expect(200);

    expect(idsOf(response.body)).toEqual([ids.rock]);
  });

  it('filters by venue', async () => {
    const response = await search('?venue=mumbai').expect(200);

    expect(idsOf(response.body)).toEqual([ids.jazz, ids.cricket]);
  });

  it('filters by category', async () => {
    const response = await search('?category=CONCERT').expect(200);

    expect(idsOf(response.body)).toEqual([ids.rock, ids.jazz]);
  });

  it('filters by date range', async () => {
    const from = daysFromNow(15).toISOString();
    const to = daysFromNow(35).toISOString();

    const response = await search(`?from=${from}&to=${to}`).expect(200);

    expect(idsOf(response.body)).toEqual([ids.jazz, ids.cricket]);
  });

  it('filters by an inclusive price range', async () => {
    const response = await search('?minPrice=800&maxPrice=1500').expect(200);

    expect(idsOf(response.body)).toEqual([ids.rock, ids.jazz]);
  });

  it('includes free events when filtering by a maximum price', async () => {
    const response = await search('?maxPrice=0').expect(200);

    expect(idsOf(response.body)).toEqual([ids.devconf]);
  });

  it('combines several filters', async () => {
    const response = await search('?venue=pune&category=CONFERENCE&maxPrice=100').expect(200);

    expect(idsOf(response.body)).toEqual([ids.devconf]);
  });

  it('returns an empty page when nothing matches', async () => {
    const response = await search('?name=opera').expect(200);

    expect(response.body).toEqual({
      data: [],
      meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
    });
  });

  it('treats SQL/LIKE metacharacters as plain text', async () => {
    const response = await search(`?name=${encodeURIComponent("%' OR 1=1 --")}`).expect(200);

    expect(response.body.data).toEqual([]);
  });

  it.each([
    ['an unknown category', '?category=OPERA'],
    ['an invalid date', '?from=yesterday'],
    [
      'a reversed date range',
      `?from=${daysFromNow(10).toISOString()}&to=${daysFromNow(5).toISOString()}`,
    ],
    ['a non-numeric price', '?minPrice=cheap'],
    ['a negative price', '?minPrice=-1'],
    ['a reversed price range', '?minPrice=500&maxPrice=100'],
    ['an unknown filter', '?organiser=someone'],
  ])('rejects %s with 400', async (_case, query) => {
    const response = await search(query).expect(400);

    expect(response.body.code).toBe('VALIDATION_FAILED');
  });

  it('requires authentication', async () => {
    await request(ctx.app.getHttpServer()).get('/api/events/search?name=rock').expect(401);
  });
});
