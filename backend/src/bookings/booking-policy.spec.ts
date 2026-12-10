import { BookingStatus } from '@prisma/client';
import { isCancellable } from './booking-policy';

describe('isCancellable', () => {
  const startsAt = new Date('2027-05-01T18:00:00.000Z');
  const before = new Date('2027-05-01T17:59:59.999Z');

  it('allows cancelling a confirmed booking before the event starts', () => {
    expect(isCancellable({ status: BookingStatus.CONFIRMED }, { startsAt }, before)).toBe(true);
  });

  it('does not allow cancelling once the event has started', () => {
    expect(isCancellable({ status: BookingStatus.CONFIRMED }, { startsAt }, startsAt)).toBe(false);
  });

  it('does not allow cancelling a booking twice', () => {
    expect(isCancellable({ status: BookingStatus.CANCELLED }, { startsAt }, before)).toBe(false);
  });
});
