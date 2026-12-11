import { formatAmount } from '@/lib/money';

/** Round amounts people actually filter by, in rupees. */
export const PRICE_PRESETS = [500, 1000, 1500, 2000, 2500, 5000, 10000] as const;

export interface PriceOption {
  value: string;
  label: string;
  disabled: boolean;
}

const asNumber = (value: string) => (value.trim() === '' ? null : Number(value));

function withCurrent(values: number[], current: string) {
  const n = asNumber(current);
  const all = n === null || Number.isNaN(n) || values.includes(n) ? values : [...values, n];
  return [...new Set(all)].sort((a, b) => a - b);
}

/** Minimum price choices; amounts above the chosen maximum are disabled. */
export function minPriceOptions(min: string, max: string): PriceOption[] {
  const upper = asNumber(max);
  return [
    { value: '', label: 'No minimum', disabled: false },
    ...withCurrent([...PRICE_PRESETS], min).map((n) => ({
      value: String(n),
      label: formatAmount(String(n)),
      disabled: upper !== null && !Number.isNaN(upper) && n > upper,
    })),
  ];
}

/** Maximum price choices, including free events only; amounts below the minimum are disabled. */
export function maxPriceOptions(min: string, max: string): PriceOption[] {
  const lower = asNumber(min);
  const below = (n: number) => lower !== null && !Number.isNaN(lower) && n < lower;
  return [
    { value: '', label: 'No maximum', disabled: false },
    ...withCurrent([0, ...PRICE_PRESETS], max).map((n) => ({
      value: String(n),
      label: n === 0 ? 'Free only' : formatAmount(String(n)),
      disabled: below(n),
    })),
  ];
}
