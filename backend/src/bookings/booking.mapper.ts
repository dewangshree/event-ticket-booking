import { Booking, Event } from '@prisma/client';
import { isCancellable } from './booking-policy';
import { BookingResponseDto } from './dto/booking-response.dto';

export type BookingWithEvent = Booking & { event: Event };

export function toBookingResponse(booking: BookingWithEvent, now: Date): BookingResponseDto {
  const { event } = booking;
  return {
    id: booking.id,
    event: {
      id: event.id,
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: event.startsAt.toISOString(),
    },
    tickets: booking.tickets,
    unitPrice: booking.unitPrice.toFixed(2),
    totalPrice: booking.totalPrice.toFixed(2),
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
    cancelledAt: booking.cancelledAt?.toISOString() ?? null,
    canCancel: isCancellable(booking, event, now),
  };
}
