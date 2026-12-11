import { CalendarDays, MapPin } from 'lucide-react';
import { memo, useId } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { categoryLabel } from '@/features/events/categories';
import type { Booking } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { dateParts, formatDateTime } from '@/lib/datetime';
import { formatMoney } from '@/lib/money';
import { bookingReference } from '../format';

interface BookingTicketProps {
  booking: Booking;
  onCancel: (booking: Booking) => void;
}

/** One booking, laid out like a ticket: date stub, event details, and what was paid. */
export const BookingTicket = memo(function BookingTicket({ booking, onCancel }: BookingTicketProps) {
  const titleId = useId();
  const { event } = booking;
  const { day, month, weekday } = dateParts(event.startsAt);
  const isCancelled = booking.status === 'CANCELLED';

  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        'grid overflow-hidden rounded-lg border border-line bg-surface shadow-card sm:grid-cols-[6.5rem_minmax(0,1fr)_15rem]',
        isCancelled && 'bg-surface/70',
      )}
    >
      <div
        aria-hidden
        className={cn(
          'flex items-center gap-3 border-b border-dashed border-line-strong px-4 py-3 sm:flex-col sm:justify-center sm:gap-0 sm:border-r sm:border-b-0',
          isCancelled ? 'bg-sunken' : 'bg-forest text-ivory',
        )}
      >
        <span className={cn('text-eyebrow', isCancelled ? 'text-muted' : 'text-amber')}>{month}</span>
        <span className="font-display text-3xl leading-none font-extrabold">{day}</span>
        <span className={cn('text-xs', isCancelled ? 'text-muted' : 'text-ivory/75')}>{weekday}</span>
      </div>

      <div className="min-w-0 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={isCancelled ? 'neutral' : 'success'}>{isCancelled ? 'Cancelled' : 'Confirmed'}</Badge>
          <span className="text-eyebrow text-muted uppercase">{categoryLabel(event.category)}</span>
        </div>
        <h2
          id={titleId}
          className={cn(
            'mt-2 text-heading',
            isCancelled ? 'text-muted line-through decoration-1' : 'text-ink',
          )}
        >
          {event.name}
        </h2>
        <p className="mt-1.5 flex items-start gap-1.5 text-sm text-muted">
          <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>{event.venue}</span>
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <CalendarDays aria-hidden className="size-4 shrink-0" />
          <time dateTime={event.startsAt}>{formatDateTime(event.startsAt)}</time>
        </p>
        <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
          <div className="flex gap-1">
            <dt>Ref</dt>
            <dd className="font-mono font-semibold tracking-wider text-ink">
              {bookingReference(booking.id)}
            </dd>
          </div>
          <div className="flex gap-1">
            <dt className="sr-only">Booking date</dt>
            <dd>Booked {formatDateTime(booking.bookedAt)}</dd>
          </div>
          {booking.cancelledAt && (
            <div className="flex gap-1">
              <dt className="sr-only">Cancellation date</dt>
              <dd>Cancelled on {formatDateTime(booking.cancelledAt)}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="flex flex-row items-end justify-between gap-3 border-t border-line px-4 py-3 sm:flex-col sm:items-end sm:justify-center sm:border-t-0 sm:border-l sm:px-5">
        <div className="sm:text-right">
          <p className="text-sm text-ink">{`${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'}`}</p>
          <p className="text-xs text-muted">{`${formatMoney(booking.unitPrice)} each`}</p>
          <p className="mt-1 font-display text-xl font-extrabold text-forest">
            {formatMoney(booking.totalPrice)}
          </p>
        </div>
        {booking.canCancel ? (
          <Button variant="outline" size="sm" onClick={() => onCancel(booking)}>
            Cancel booking
          </Button>
        ) : (
          !isCancelled && (
            <p className="max-w-44 text-xs text-muted sm:text-right">
              This event has started, so the booking can no longer be cancelled.
            </p>
          )
        )}
      </div>
    </article>
  );
});
