import { EventCategory, Prisma } from '@prisma/client';
import { ValidationError } from '../common/errors/app.exception';
import { buildEventSearchWhere } from './event-search';

describe('buildEventSearchWhere', () => {
  const now = new Date('2027-01-01T00:00:00.000Z');

  it('restricts results to upcoming, non-deleted events when no filters are given', () => {
    expect(buildEventSearchWhere({}, now)).toEqual({
      deletedAt: null,
      startsAt: { gt: now },
    });
  });

  it('matches name and venue as case-insensitive substrings', () => {
    const where = buildEventSearchWhere({ name: 'rock', venue: 'arena' }, now);

    expect(where).toMatchObject({
      name: { contains: 'rock', mode: 'insensitive' },
      venue: { contains: 'arena', mode: 'insensitive' },
    });
  });

  it('filters by category', () => {
    expect(buildEventSearchWhere({ category: EventCategory.SPORTS }, now)).toMatchObject({
      category: EventCategory.SPORTS,
    });
  });

  it('combines a date range with the upcoming-only rule', () => {
    const from = '2027-02-01T00:00:00.000Z';
    const to = '2027-02-28T23:59:59.999Z';

    expect(buildEventSearchWhere({ from, to }, now).startsAt).toEqual({
      gt: now,
      gte: new Date(from),
      lte: new Date(to),
    });
  });

  it('filters by an inclusive price range using exact decimals', () => {
    const where = buildEventSearchWhere({ minPrice: 10.5, maxPrice: 99.99 }, now);

    expect(where.ticketPrice).toEqual({
      gte: new Prisma.Decimal('10.5'),
      lte: new Prisma.Decimal('99.99'),
    });
  });

  it('rejects a date range whose start is after its end', () => {
    expect(() =>
      buildEventSearchWhere({ from: '2027-03-01T00:00:00Z', to: '2027-02-01T00:00:00Z' }, now),
    ).toThrow(ValidationError);
  });

  it('rejects a price range whose minimum exceeds its maximum', () => {
    expect(() => buildEventSearchWhere({ minPrice: 100, maxPrice: 50 }, now)).toThrow(
      ValidationError,
    );
  });
});
