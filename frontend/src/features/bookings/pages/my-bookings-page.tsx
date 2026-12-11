import { Ticket } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useDocumentTitle } from '@/hooks/use-document-title';
import type { Booking, BookingStatus } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { BookingTicket } from '../components/booking-ticket';
import { CancelBookingDialog } from '../components/cancel-booking-dialog';
import { useMyBookings } from '../hooks';

type StatusFilter = 'ALL' | BookingStatus;

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export default function MyBookingsPage() {
  useDocumentTitle('My bookings');
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const bookings = useMyBookings(page);
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [toCancel, setToCancel] = useState<Booking | null>(null);
  const onCancel = useCallback((booking: Booking) => setToCancel(booking), []);

  const all = useMemo(() => bookings.data?.data ?? [], [bookings.data]);
  // Filtering applies to the loaded page (the API has no status filter).
  const counts = useMemo(
    () => ({
      ALL: all.length,
      CONFIRMED: all.filter((b) => b.status === 'CONFIRMED').length,
      CANCELLED: all.filter((b) => b.status === 'CANCELLED').length,
    }),
    [all],
  );
  const visible = status === 'ALL' ? all : all.filter((b) => b.status === status);

  return (
    <div className="mx-auto max-w-(--container-page) px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Your tickets"
        title="My bookings"
        description="Every booking you have made, newest first, with the price you paid. You can cancel until the event starts."
      />

      {bookings.isPending ? (
        <div role="status" aria-label="Loading bookings" className="mt-8 space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-36 rounded-lg" />
          ))}
        </div>
      ) : bookings.isError && !bookings.data ? (
        <ErrorState
          className="mt-8"
          error={bookings.error}
          onRetry={() => void bookings.refetch()}
          retrying={bookings.isFetching}
        />
      ) : all.length === 0 ? (
        <EmptyState
          className="mt-8"
          icon={Ticket}
          title="No bookings yet"
          description="When you book tickets they will appear here, with everything you need on the day."
          action={
            <Button asChild>
              <Link to="/">Browse events</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div role="group" aria-label="Filter by status" className="mt-8 flex gap-2">
            {FILTERS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={status === value}
                onClick={() => setStatus(value)}
                className={cn(
                  'inline-flex h-9 items-center gap-2 rounded-md border px-3.5 text-sm font-medium transition-colors',
                  status === value
                    ? 'border-forest bg-forest text-ivory'
                    : 'border-line bg-surface text-muted hover:text-ink',
                )}
              >
                {label}
                <span className={cn('text-xs', status === value ? 'text-ivory/75' : 'text-subtle')}>
                  {counts[value]}
                </span>
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <EmptyState
              className="mt-6"
              icon={Ticket}
              title={status === 'CANCELLED' ? 'No cancelled bookings' : 'No confirmed bookings'}
              description="Switch the filter to see your other bookings."
            />
          ) : (
            <ul className="mt-6 space-y-4">
              {visible.map((booking) => (
                <li key={booking.id}>
                  <BookingTicket booking={booking} onCancel={onCancel} />
                </li>
              ))}
            </ul>
          )}

          <div className="mt-8">
            <Pagination
              meta={bookings.data.meta}
              disabled={bookings.isPlaceholderData}
              onPageChange={(next) => setSearchParams(next > 1 ? { page: String(next) } : {})}
            />
          </div>
        </>
      )}

      {toCancel && (
        <CancelBookingDialog key={toCancel.id} booking={toCancel} onClose={() => setToCancel(null)} />
      )}
    </div>
  );
}
