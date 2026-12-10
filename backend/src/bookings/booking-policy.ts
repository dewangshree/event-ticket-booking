import { Booking, BookingStatus, Event } from '@prisma/client';

/** A booking can be cancelled only while it is confirmed and its event has not started. */
export function isCancellable(
  booking: Pick<Booking, 'status'>,
  event: Pick<Event, 'startsAt'>,
  now: Date,
): boolean {
  return booking.status === BookingStatus.CONFIRMED && event.startsAt.getTime() > now.getTime();
}
