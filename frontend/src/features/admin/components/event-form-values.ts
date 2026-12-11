import { toLocalInputValue } from '@/lib/datetime';
import type { EventFormValues } from '../schemas';

export const emptyEventForm: EventFormValues = {
  code: '',
  name: '',
  venue: '',
  category: '',
  startsAt: '',
  ticketPrice: '',
  availableSeats: '',
};

/** Form values for an existing event, in the viewer's local time. */
export function eventToFormValues(event: {
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: string;
}): EventFormValues {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: toLocalInputValue(event.startsAt),
    ticketPrice: event.ticketPrice,
  };
}
