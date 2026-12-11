import { Pencil, Plus, Trash2 } from 'lucide-react';
import { memo } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { categoryLabel } from '@/features/events/categories';
import type { Event } from '@/lib/api/types';
import { formatDateTime } from '@/lib/datetime';
import { formatPrice } from '@/lib/money';

export type EventAction = 'edit' | 'add-seats' | 'delete';

interface EventsTableProps {
  events: Event[];
  onAction: (action: EventAction, event: Event) => void;
}

function EventStatus({ event }: { event: Event }) {
  if (event.hasStarted) return <Badge tone="neutral">Started</Badge>;
  if (event.isSoldOut) return <Badge tone="danger">Sold out</Badge>;
  return <Badge tone="success">On sale</Badge>;
}

// Below lg the table collapses into stacked cards: rows become blocks and each cell shows its
// column name from data-label. From lg the table scrolls inside its own container (made
// `relative` so visually hidden labels cannot widen the page). One DOM serves both layouts, so screen readers get a real table
// on wide screens and there is nothing duplicated.
const cell =
  'px-4 py-3 align-middle max-lg:flex max-lg:justify-between max-lg:gap-4 max-lg:px-0 max-lg:py-1.5 max-lg:before:font-medium max-lg:before:text-muted max-lg:before:content-[attr(data-label)]';

export const EventsTable = memo(function EventsTable({ events, onAction }: EventsTableProps) {
  return (
    <div className="relative overflow-x-auto rounded-lg border border-line bg-surface shadow-card max-lg:overflow-visible max-lg:border-0 max-lg:bg-transparent max-lg:shadow-none">
      <table aria-label="Events" className="w-full text-left text-sm max-lg:block">
        <thead className="border-b border-line bg-ivory text-xs tracking-wide text-muted uppercase max-lg:sr-only">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">
              Code
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Event
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Category
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Venue
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Starts
            </th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">
              Price
            </th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">
              Seats
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Status
            </th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line max-lg:block max-lg:space-y-3 max-lg:divide-y-0">
          {events.map((event) => (
            <tr
              key={event.id}
              className="hover:bg-ivory/60 max-lg:block max-lg:rounded-lg max-lg:border max-lg:border-line max-lg:bg-surface max-lg:p-4 max-lg:shadow-card"
            >
              <td data-label="Code" className={`${cell} font-mono text-xs font-semibold tracking-wider`}>
                {event.code}
              </td>
              <td data-label="Event" className={`${cell} font-semibold text-ink`}>
                {event.name}
              </td>
              <td data-label="Category" className={cell}>
                {categoryLabel(event.category)}
              </td>
              <td data-label="Venue" className={`${cell} max-w-56 text-muted md:truncate`}>
                {event.venue}
              </td>
              <td data-label="Starts" className={`${cell} whitespace-nowrap text-muted`}>
                <time dateTime={event.startsAt}>{formatDateTime(event.startsAt)}</time>
              </td>
              <td data-label="Price" className={`${cell} text-right font-medium whitespace-nowrap`}>
                {formatPrice(event.ticketPrice)}
              </td>
              <td data-label="Seats" className={`${cell} text-right tabular-nums`}>
                {event.availableSeats.toLocaleString('en-IN')}
              </td>
              <td data-label="Status" className={cell}>
                <EventStatus event={event} />
              </td>
              <td className="px-4 py-3 max-lg:mt-3 max-lg:border-t max-lg:border-line max-lg:px-0 max-lg:pt-3 max-lg:pb-0">
                <div className="flex justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Edit ${event.name}`}
                    onClick={() => onAction('edit', event)}
                  >
                    <Pencil aria-hidden />
                    <span className="lg:sr-only">Edit</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Add seats to ${event.name}`}
                    onClick={() => onAction('add-seats', event)}
                  >
                    <Plus aria-hidden />
                    <span className="lg:sr-only">Seats</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${event.name}`}
                    className="text-danger hover:bg-danger-soft"
                    onClick={() => onAction('delete', event)}
                  >
                    <Trash2 aria-hidden />
                    <span className="lg:sr-only">Delete</span>
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
