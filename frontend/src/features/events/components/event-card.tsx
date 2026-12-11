import { Clock, MapPin } from 'lucide-react';
import { memo, useId } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Event } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { dateParts } from '@/lib/datetime';
import { formatPrice } from '@/lib/money';
import { CATEGORY_META, eventPhoto } from '../categories';
import { bookingAvailability } from '../availability';
import { useHasStarted } from '../hooks/use-has-started';

interface EventCardProps {
  event: Event;
  onBook: (event: Event) => void;
  /** The first row is above the fold: load its photo eagerly. */
  priority?: boolean;
}

/**
 * Memoised: the grid re-renders on every background refresh, but cards whose event did not
 * change keep the same object identity from TanStack Query's structural sharing and skip work.
 */
export const EventCard = memo(function EventCard({ event, onBook, priority = false }: EventCardProps) {
  const titleId = useId();
  const { day, month, weekday, time } = dateParts(event.startsAt);
  const category = CATEGORY_META[event.category];
  const availability = bookingAvailability(event, useHasStarted(event.startsAt));

  return (
    <article
      aria-labelledby={titleId}
      className="group flex flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-card transition-shadow duration-(--duration-base) hover:shadow-raised"
    >
      <div className="relative aspect-video overflow-hidden bg-sunken">
        <img
          src={eventPhoto(event)}
          alt=""
          width={640}
          height={360}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
        />
        <Badge tone="inverse" className="absolute top-3 left-3">
          {category.label}
        </Badge>
      </div>

      <div className="flex flex-1 gap-4 p-4">
        <div
          aria-hidden
          className="flex w-14 shrink-0 flex-col items-center justify-center self-start rounded-md border border-line bg-ivory py-2"
        >
          <span className="text-eyebrow text-amber-text">{month}</span>
          <span className="font-display text-2xl leading-none font-extrabold text-forest">{day}</span>
        </div>
        <div className="min-w-0 flex-1">
          <h3 id={titleId} className="line-clamp-2 text-heading text-ink">
            {event.name}
          </h3>
          <p className="mt-1.5 flex items-start gap-1.5 text-sm text-muted">
            <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span className="line-clamp-1">{event.venue}</span>
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
            <Clock aria-hidden className="size-4 shrink-0" />
            <time dateTime={event.startsAt}>
              {weekday}, {day} {month.charAt(0)}
              {month.slice(1).toLowerCase()} · {time}
            </time>
          </p>
        </div>
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 border-t border-dashed border-line-strong px-4 py-3">
        <div>
          <p className="text-lg font-bold text-forest">{formatPrice(event.ticketPrice)}</p>
          <p
            className={cn(
              'text-xs',
              availability.tone === 'muted' ? 'text-muted' : 'font-medium text-amber-text',
            )}
          >
            {availability.seatsLabel}
          </p>
        </div>
        <Button
          size="sm"
          variant={availability.canBook ? 'primary' : 'outline'}
          disabled={!availability.canBook}
          onClick={() => onBook(event)}
        >
          {availability.actionLabel}
        </Button>
      </div>
    </article>
  );
});
