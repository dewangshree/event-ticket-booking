import { describe, expect, it } from 'vitest';
import { formatMoney, formatPrice, multiplyMoney } from './money';

describe('multiplyMoney', () => {
  it('multiplies decimal strings exactly, without floating-point drift', () => {
    // 0.1 * 3 in floating point is 0.30000000000000004
    expect(multiplyMoney('0.10', 3)).toBe('0.30');
    expect(multiplyMoney('1499.50', 3)).toBe('4498.50');
    expect(multiplyMoney('19.99', 7)).toBe('139.93');
  });

  it('keeps two decimal places for whole amounts and zero', () => {
    expect(multiplyMoney('500', 2)).toBe('1000.00');
    expect(multiplyMoney('0.00', 4)).toBe('0.00');
  });
});

describe('formatMoney', () => {
  it('formats a backend decimal string as Indian rupees', () => {
    expect(formatMoney('1499.50')).toBe('₹1,499.50');
    expect(formatMoney('125000.00')).toBe('₹1,25,000.00');
  });
});

describe('formatPrice', () => {
  it('labels zero-priced tickets as free', () => {
    expect(formatPrice('0.00')).toBe('Free');
    expect(formatPrice('250.00')).toBe('₹250.00');
  });
});
