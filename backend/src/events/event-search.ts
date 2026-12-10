import { EventCategory, Prisma } from '@prisma/client';
import { ValidationError } from '../common/errors/app.exception';

export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: EventCategory;
  /** ISO-8601; events starting at or after this instant. */
  from?: string;
  /** ISO-8601; events starting at or before this instant. */
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

/**
 * Translates search criteria into a Prisma filter. Prisma parameterises every value,
 * so user input is never interpolated into SQL. Results are always limited to
 * upcoming, non-deleted events.
 */
export function buildEventSearchWhere(
  criteria: EventSearchCriteria,
  now: Date,
): Prisma.EventWhereInput {
  const from = criteria.from ? new Date(criteria.from) : undefined;
  const to = criteria.to ? new Date(criteria.to) : undefined;
  if (from && to && from > to) {
    throw new ValidationError('from must be earlier than or equal to to');
  }
  if (
    criteria.minPrice !== undefined &&
    criteria.maxPrice !== undefined &&
    criteria.minPrice > criteria.maxPrice
  ) {
    throw new ValidationError('minPrice must be less than or equal to maxPrice');
  }

  return {
    deletedAt: null,
    startsAt: { gt: now, ...(from && { gte: from }), ...(to && { lte: to }) },
    ...(criteria.name && { name: { contains: criteria.name, mode: 'insensitive' } }),
    ...(criteria.venue && { venue: { contains: criteria.venue, mode: 'insensitive' } }),
    ...(criteria.category && { category: criteria.category }),
    ...priceRange(criteria.minPrice, criteria.maxPrice),
  };
}

function priceRange(min?: number, max?: number): Prisma.EventWhereInput {
  if (min === undefined && max === undefined) return {};
  return {
    ticketPrice: {
      ...(min !== undefined && { gte: new Prisma.Decimal(min) }),
      ...(max !== undefined && { lte: new Prisma.Decimal(max) }),
    },
  };
}
