import type { Event } from '@/lib/api/types';
import { Skeleton } from '@/components/ui/skeleton';
import { EventCard } from './event-card';

const gridClass = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3';

export function EventGrid({ events, onBook }: { events: Event[]; onBook: (event: Event) => void }) {
  return (
    <ul className={gridClass}>
      {events.map((event, index) => (
        <li key={event.id} className="flex">
          <div className="flex w-full flex-col [&>article]:flex-1">
            <EventCard event={event} onBook={onBook} priority={index < 3} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Same footprint as the real cards, so nothing jumps when results arrive. */
export function EventGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading events" className={gridClass}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="overflow-hidden rounded-lg border border-line bg-surface">
          <Skeleton className="aspect-video rounded-none" />
          <div className="flex gap-4 p-4">
            <Skeleton className="h-14 w-14" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-4 w-2/5" />
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-dashed border-line px-4 py-3">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
      ))}
    </div>
  );
}
