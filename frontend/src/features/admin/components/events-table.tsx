import { Pencil, Plus, Trash2 } from 'lucide-react';
import { memo } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { categoryLabel } from '@/features/events/categories';
import type { Event } from '@/lib/api/types';
import { formatDate, formatTime } from '@/lib/datetime';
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

// Below xl the table collapses into stacked cards: rows become blocks and each cell shows its
// column name from data-label. Nine columns need about 1,100px, which only fits from xl. The
// container is `relative overflow-x-auto` as a safety net so visually hidden labels or very
// long values can never widen the page. One DOM serves both layouts, so screen readers get a
// real table on wide screens and nothing is duplicated.
// overflow-wrap:anywhere (unlike break-word) also lowers the cell's minimum width, so a long code
// or name wraps instead of widening the table or the card.
const cell =
  'px-3 py-3 align-middle [overflow-wrap:anywhere] max-xl:flex max-xl:justify-between max-xl:gap-4 max-xl:px-0 max-xl:py-1.5 max-xl:before:font-medium max-xl:before:text-muted max-xl:before:content-[attr(data-label)]';

export const EventsTable = memo(function EventsTable({ events, onAction }: EventsTableProps) {
  return (
    <div className="relative overflow-x-auto rounded-lg border border-line bg-surface shadow-card max-xl:overflow-visible max-xl:border-0 max-xl:bg-transparent max-xl:shadow-none">
      <table aria-label="Events" className="w-full text-left text-sm max-xl:block">
        <thead className="border-b border-line bg-ivory text-xs tracking-wide text-muted uppercase max-xl:sr-only">
          <tr>
            <th scope="col" className="px-3 py-3 font-semibold">
              Code
            </th>
            <th scope="col" className="px-3 py-3 font-semibold">
              Event
            </th>
            <th scope="col" className="px-3 py-3 font-semibold">
              Category
            </th>
            <th scope="col" className="px-3 py-3 font-semibold">
              Venue
            </th>
            <th scope="col" className="px-3 py-3 font-semibold">
              Starts
            </th>
            <th scope="col" className="px-3 py-3 text-right font-semibold">
              Price
            </th>
            <th scope="col" className="px-3 py-3 text-right font-semibold">
              Seats
            </th>
            <th scope="col" className="px-3 py-3 font-semibold">
              Status
            </th>
            <th scope="col" className="px-3 py-3 text-right font-semibold">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line max-xl:block max-xl:space-y-3 max-xl:divide-y-0">
          {events.map((event) => (
            <tr
              key={event.id}
              className="hover:bg-ivory/60 max-xl:block max-xl:rounded-lg max-xl:border max-xl:border-line max-xl:bg-surface max-xl:p-4 max-xl:shadow-card"
            >
              <td data-label="Code" className={`${cell} font-mono text-xs font-semibold tracking-wider`}>
                {event.code}
              </td>
              <td data-label="Event" className={`${cell} font-semibold text-ink`}>
                {event.name}
              </td>
              <td data-label="Category" className={`${cell} whitespace-nowrap`}>
                {categoryLabel(event.category)}
              </td>
              <td data-label="Venue" className={`${cell} text-muted`}>
                {/* max-width is ignored on table cells, so the truncating box is an inner span. */}
                <span className="xl:block xl:max-w-48 xl:truncate" title={event.venue}>
                  {event.venue}
                </span>
              </td>
              <td data-label="Starts" className={`${cell} text-muted`}>
                <time dateTime={event.startsAt} className="whitespace-nowrap">
                  <span className="xl:block">{formatDate(event.startsAt)}</span>
                  <span className="before:content-['_·_'] xl:block xl:text-xs xl:before:content-none">
                    {formatTime(event.startsAt)}
                  </span>
                </time>
              </td>
              <td data-label="Price" className={`${cell} text-right font-medium whitespace-nowrap`}>
                {formatPrice(event.ticketPrice)}
              </td>
              <td data-label="Seats" className={`${cell} text-right whitespace-nowrap tabular-nums`}>
                {event.availableSeats.toLocaleString('en-IN')}
              </td>
              <td data-label="Status" className={cell}>
                <EventStatus event={event} />
              </td>
              <td className="px-3 py-3 max-xl:mt-3 max-xl:border-t max-xl:border-line max-xl:px-0 max-xl:pt-3 max-xl:pb-0">
                <div className="flex justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="xl:w-8 xl:px-0"
                    aria-label={`Edit ${event.name}`}
                    onClick={() => onAction('edit', event)}
                  >
                    <Pencil aria-hidden />
                    <span className="xl:sr-only">Edit</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="xl:w-8 xl:px-0"
                    aria-label={`Add seats to ${event.name}`}
                    onClick={() => onAction('add-seats', event)}
                  >
                    <Plus aria-hidden />
                    <span className="xl:sr-only">Seats</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${event.name}`}
                    className="text-danger hover:bg-danger-soft xl:w-8 xl:px-0"
                    onClick={() => onAction('delete', event)}
                  >
                    <Trash2 aria-hidden />
                    <span className="xl:sr-only">Delete</span>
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
