import { describe, expect, it } from 'vitest';
import { fromLocalInputValue, hasStarted, toLocalInputValue } from './datetime';

// The test setup pins TZ to Asia/Kolkata (UTC+05:30, no DST) so conversions are deterministic.
describe('local date-time input conversion', () => {
  it('converts a datetime-local value to an ISO-8601 UTC timestamp', () => {
    expect(fromLocalInputValue('2027-02-14T19:30')).toBe('2027-02-14T14:00:00.000Z');
  });

  it('converts an ISO timestamp back to a datetime-local value in local time', () => {
    expect(toLocalInputValue('2027-02-14T14:00:00.000Z')).toBe('2027-02-14T19:30');
  });

  it('returns null for an empty or invalid value', () => {
    expect(fromLocalInputValue('')).toBeNull();
    expect(fromLocalInputValue('not-a-date')).toBeNull();
  });
});

describe('hasStarted', () => {
  const now = new Date('2027-01-01T10:00:00.000Z');

  it('is true at and after the start instant', () => {
    expect(hasStarted('2027-01-01T10:00:00.000Z', now)).toBe(true);
    expect(hasStarted('2026-12-31T10:00:00.000Z', now)).toBe(true);
  });

  it('is false before the start instant', () => {
    expect(hasStarted('2027-01-01T10:00:00.001Z', now)).toBe(false);
  });
});
