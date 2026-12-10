import { Prisma } from '@prisma/client';
import { calculateTotalPrice } from './pricing';

describe('calculateTotalPrice', () => {
  it('multiplies the unit price by the number of tickets', () => {
    expect(calculateTotalPrice(new Prisma.Decimal('1499.50'), 2).toFixed(2)).toBe('2999.00');
  });

  it('is exact where binary floating point is not (0.1 x 3 = 0.30)', () => {
    expect(0.1 * 3).not.toBe(0.3);
    expect(calculateTotalPrice(new Prisma.Decimal('0.10'), 3).toFixed(2)).toBe('0.30');
  });

  it('handles free events', () => {
    expect(calculateTotalPrice(new Prisma.Decimal('0'), 5).toFixed(2)).toBe('0.00');
  });

  it.each([0, -1, 1.5])('refuses an invalid ticket count (%p)', (tickets) => {
    expect(() => calculateTotalPrice(new Prisma.Decimal('10'), tickets)).toThrow(RangeError);
  });
});
