import type { Event } from '@/lib/api/types';

export interface BookingAvailability {
  canBook: boolean;
  actionLabel: string;
  seatsLabel: string;
  tone: 'muted' | 'attention';
}

const LOW_SEAT_THRESHOLD = 10;

/**
 * Book-button state for an event. `startedLocally` covers an event that starts while the page
 * is open; the backend re-checks both conditions on every booking regardless.
 */
export function bookingAvailability(event: Event, startedLocally: boolean): BookingAvailability {
  if (event.hasStarted || startedLocally) {
    return { canBook: false, actionLabel: 'Booking closed', seatsLabel: 'Event has started', tone: 'muted' };
  }
  if (event.isSoldOut || event.availableSeats === 0) {
    return { canBook: false, actionLabel: 'Sold out', seatsLabel: 'No seats left', tone: 'attention' };
  }
  const seats = event.availableSeats;
  return {
    canBook: true,
    actionLabel: 'Book tickets',
    seatsLabel: `${seats.toLocaleString('en-IN')} ${seats === 1 ? 'seat' : 'seats'} left`,
    tone: seats <= LOW_SEAT_THRESHOLD ? 'attention' : 'muted',
  };
}
