import { Event } from '@prisma/client';
import { EventResponseDto } from './dto/event-response.dto';

export function toEventResponse(event: Event, now: Date): EventResponseDto {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    ticketPrice: event.ticketPrice.toFixed(2),
    availableSeats: event.availableSeats,
    isSoldOut: event.availableSeats === 0,
    hasStarted: event.startsAt.getTime() <= now.getTime(),
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}
