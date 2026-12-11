import { describe, expect, it } from 'vitest';
import { hasActiveFilters, parseFilters, toSearchQuery, validateFilters, writeFilters } from './filters';

const params = (query: string) => new URLSearchParams(query);

describe('parseFilters', () => {
  it('reads every supported filter from the URL', () => {
    expect(
      parseFilters(
        params(
          'name=ritviz&venue=pune&category=CONCERT&from=2027-01-01&to=2027-01-31&minPrice=100&maxPrice=2000&page=2',
        ),
      ),
    ).toEqual({
      name: 'ritviz',
      venue: 'pune',
      category: 'CONCERT',
      from: '2027-01-01',
      to: '2027-01-31',
      minPrice: '100',
      maxPrice: '2000',
      page: 2,
    });
  });

  it('ignores unknown categories and invalid page numbers', () => {
    const filters = parseFilters(params('category=PARTY&page=-3'));
    expect(filters.category).toBe('');
    expect(filters.page).toBe(1);
  });
});

describe('validateFilters', () => {
  const base = parseFilters(params(''));

  it('rejects a minimum price above the maximum', () => {
    expect(validateFilters({ ...base, minPrice: '500', maxPrice: '100' })).toEqual({
      maxPrice: 'Maximum price must be at least the minimum',
    });
  });

  it('rejects negative, non-numeric and over-precise prices', () => {
    expect(validateFilters({ ...base, minPrice: '-5' }).minPrice).toBe('Enter a price of 0 or more');
    expect(validateFilters({ ...base, maxPrice: 'abc' }).maxPrice).toBe('Enter a valid amount');
    expect(validateFilters({ ...base, minPrice: '10.555' }).minPrice).toBe('Use at most 2 decimal places');
  });

  it('rejects an end date before the start date', () => {
    expect(validateFilters({ ...base, from: '2027-02-10', to: '2027-02-01' })).toEqual({
      to: 'End date must be on or after the start date',
    });
  });

  it('accepts a valid combination', () => {
    expect(
      validateFilters({ ...base, minPrice: '0', maxPrice: '0', from: '2027-02-01', to: '2027-02-01' }),
    ).toEqual({});
  });
});

describe('toSearchQuery', () => {
  it('converts dates to the start and end of the local day and prices to numbers', () => {
    const filters = parseFilters(params('name=%20ritviz%20&from=2027-02-01&to=2027-02-01&minPrice=99.5'));
    expect(toSearchQuery(filters, 12)).toEqual({
      name: 'ritviz',
      from: '2027-01-31T18:30:00.000Z',
      to: '2027-02-01T18:29:59.999Z',
      minPrice: 99.5,
      page: 1,
      pageSize: 12,
    });
  });

  it('omits empty filters so the backend sees only what was chosen', () => {
    expect(toSearchQuery(parseFilters(params('category=SPORTS')), 12)).toEqual({
      category: 'SPORTS',
      page: 1,
      pageSize: 12,
    });
  });
});

describe('hasActiveFilters / writeFilters', () => {
  it('detects active filters and ignores the page', () => {
    expect(hasActiveFilters(parseFilters(params('page=3')))).toBe(false);
    expect(hasActiveFilters(parseFilters(params('venue=nsci')))).toBe(true);
  });

  it('writes only non-empty values back to the URL', () => {
    const filters = { ...parseFilters(params('')), category: 'THEATRE' as const, page: 1 };
    expect(writeFilters(filters).toString()).toBe('category=THEATRE');
  });
});
