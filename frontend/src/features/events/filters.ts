import Decimal from 'decimal.js';
import { EVENT_CATEGORIES, type EventCategory, type EventSearchQuery } from '@/lib/api/types';
import { fromLocalDateValue } from '@/lib/datetime';

/**
 * Discovery filters as they live in the URL (strings, exactly as typed), so a filtered view
 * can be bookmarked, shared and restored with the back button.
 */
export interface EventFilters {
  name: string;
  venue: string;
  category: EventCategory | '';
  /** yyyy-mm-dd, local calendar day */
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
  page: number;
}

export type FilterField = Exclude<keyof EventFilters, 'page'>;
export type FilterErrors = Partial<Record<FilterField, string>>;

export const FILTER_FIELDS: readonly FilterField[] = [
  'name',
  'venue',
  'category',
  'from',
  'to',
  'minPrice',
  'maxPrice',
];

export const EMPTY_FILTERS: EventFilters = {
  name: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
  page: 1,
};

const isCategory = (value: string): value is EventCategory =>
  (EVENT_CATEGORIES as readonly string[]).includes(value);

export function parseFilters(params: URLSearchParams): EventFilters {
  const category = params.get('category') ?? '';
  const page = Number(params.get('page'));
  return {
    name: params.get('name') ?? '',
    venue: params.get('venue') ?? '',
    category: isCategory(category) ? category : '',
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function writeFilters(filters: EventFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const field of FILTER_FIELDS) {
    const value = filters[field].trim();
    if (value) params.set(field, value);
  }
  if (filters.page > 1) params.set('page', String(filters.page));
  return params;
}

export const hasActiveFilters = (filters: EventFilters) =>
  FILTER_FIELDS.some((field) => filters[field].trim() !== '');

export const sameFilters = (a: EventFilters, b: EventFilters) =>
  FILTER_FIELDS.every((field) => a[field].trim() === b[field].trim());

function priceError(value: string): string | undefined {
  if (!value.trim()) return undefined;
  if (!/^-?\d+(\.\d+)?$/.test(value.trim())) return 'Enter a valid amount';
  const amount = new Decimal(value.trim());
  if (amount.isNegative()) return 'Enter a price of 0 or more';
  if (amount.decimalPlaces() > 2) return 'Use at most 2 decimal places';
  return undefined;
}

/** Mirrors the backend's search validation (non-negative prices, ordered ranges). */
export function validateFilters(filters: EventFilters): FilterErrors {
  const errors: FilterErrors = {};
  const minPrice = priceError(filters.minPrice);
  const maxPrice = priceError(filters.maxPrice);
  if (minPrice) errors.minPrice = minPrice;
  if (maxPrice) errors.maxPrice = maxPrice;
  if (!minPrice && !maxPrice && filters.minPrice.trim() && filters.maxPrice.trim()) {
    if (new Decimal(filters.minPrice.trim()).greaterThan(filters.maxPrice.trim())) {
      errors.maxPrice = 'Maximum price must be at least the minimum';
    }
  }
  if (filters.from && filters.to && filters.to < filters.from) {
    errors.to = 'End date must be on or after the start date';
  }
  return errors;
}

/** URL filters -> /events/search query. Empty values are omitted; dates cover whole local days. */
export function toSearchQuery(filters: EventFilters, pageSize: number): EventSearchQuery {
  const query: EventSearchQuery = {};
  const name = filters.name.trim();
  const venue = filters.venue.trim();
  if (name) query.name = name;
  if (venue) query.venue = venue;
  if (filters.category) query.category = filters.category;
  const from = filters.from ? fromLocalDateValue(filters.from, 'start') : null;
  const to = filters.to ? fromLocalDateValue(filters.to, 'end') : null;
  if (from) query.from = from;
  if (to) query.to = to;
  if (filters.minPrice.trim()) query.minPrice = Number(filters.minPrice.trim());
  if (filters.maxPrice.trim()) query.maxPrice = Number(filters.maxPrice.trim());
  query.page = filters.page;
  query.pageSize = pageSize;
  return query;
}
