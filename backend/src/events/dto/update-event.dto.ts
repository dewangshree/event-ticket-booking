import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateEventDto } from './create-event.dto';

/**
 * Partial update of event details. `availableSeats` is deliberately excluded: inventory
 * only changes through bookings, cancellations and the dedicated add-seats endpoint, so
 * an edit can never silently oversell or erase sold seats. Sending it yields 400.
 */
export class UpdateEventDto extends PartialType(
  OmitType(CreateEventDto, ['availableSeats'] as const),
) {}
