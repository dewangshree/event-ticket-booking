import { Prisma } from '@prisma/client';

/**
 * Total = unit price x tickets, in exact decimal arithmetic (never JS floats).
 * The database enforces the same equation with a CHECK constraint.
 */
export function calculateTotalPrice(unitPrice: Prisma.Decimal, tickets: number): Prisma.Decimal {
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw new RangeError('tickets must be a whole number of at least 1');
  }
  return unitPrice.mul(tickets).toDecimalPlaces(2);
}
