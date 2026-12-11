import Decimal from 'decimal.js';

/**
 * Money arrives from the API as decimal strings ("1499.50"). All arithmetic goes through
 * decimal.js so totals match the backend's NUMERIC(12,2) maths exactly; floats never touch money.
 */

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** unitPrice x quantity, as a 2-decimal string. */
export function multiplyMoney(unitPrice: string, quantity: number): string {
  return new Decimal(unitPrice).times(quantity).toFixed(2);
}

/** "1499.50" -> "₹1,499.50" (Indian digit grouping). */
export function formatMoney(amount: string): string {
  return inr.format(new Decimal(amount).toFixed(2) as Intl.StringNumericLiteral);
}

/** Ticket price label: zero-priced events read as "Free". */
export function formatPrice(amount: string): string {
  return new Decimal(amount).isZero() ? 'Free' : formatMoney(amount);
}

const inrCompact = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Display-only label for user-entered amounts (filters): "100" -> "₹100", "99.5" -> "₹99.50". */
export function formatAmount(amount: string): string {
  const value = new Decimal(amount);
  return value.isInteger()
    ? inrCompact.format(value.toFixed(0) as Intl.StringNumericLiteral)
    : formatMoney(amount);
}
