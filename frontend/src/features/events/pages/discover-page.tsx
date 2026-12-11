import { CalendarSearch, SearchX } from 'lucide-react';
import { useCallback, useState } from 'react';
import { BookingDialog } from '@/features/bookings/components/booking-dialog';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { useDocumentTitle } from '@/hooks/use-document-title';
import type { Event } from '@/lib/api/types';
import { ActiveFilters } from '../components/active-filters';
import { DiscoverToolbar } from '../components/discover-toolbar';
import { EventGrid, EventGridSkeleton } from '../components/event-grid';
import { hasActiveFilters, validateFilters } from '../filters';
import { useEventResults } from '../hooks/use-event-results';
import { useFilterDraft } from '../hooks/use-filter-draft';

export default function DiscoverPage() {
  useDocumentTitle('Discover events');
  const { applied, draft, errors, change, clearAll, remove, goToPage } = useFilterDraft();
  const appliedValid = Object.keys(validateFilters(applied)).length === 0;
  const results = useEventResults(applied, appliedValid);
  const [selected, setSelected] = useState<Event | null>(null);
  const filtered = hasActiveFilters(applied);
  const onBook = useCallback((event: Event) => setSelected(event), []);

  const total = results.data?.meta.total ?? 0;
  // Show the freshest copy of the selected event (seat counts refresh in the background).
  const selectedEvent = selected ? (results.data?.data.find((e) => e.id === selected.id) ?? selected) : null;

  return (
    <div className="mx-auto max-w-(--container-page) px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Discover"
        title="Upcoming events"
        description="Search what is on, compare dates and prices, and book in a few taps. Seat counts refresh automatically."
      />

      <div className="mt-6 space-y-4">
        <DiscoverToolbar draft={draft} errors={errors} onChange={change} />
        <ActiveFilters filters={applied} onRemove={remove} onClearAll={clearAll} />
      </div>

      <div className="mt-6 flex items-center justify-between">
        <p aria-live="polite" className="text-sm text-muted">
          {results.data && (total === 1 ? '1 event' : `${total.toLocaleString('en-IN')} events`)}
        </p>
        {results.isFetching && !results.isPending && <span className="text-xs text-muted">Updating…</span>}
      </div>

      <div className="mt-3">
        {!appliedValid ? (
          <EmptyState
            icon={SearchX}
            title="Fix the highlighted filters"
            description="One of the filters has a value that cannot be searched. Correct it above or clear the filters."
            action={
              <Button variant="outline" onClick={clearAll}>
                Clear all
              </Button>
            }
          />
        ) : results.isPending ? (
          <EventGridSkeleton />
        ) : results.isError && !results.data ? (
          <ErrorState
            error={results.error}
            onRetry={() => void results.refetch()}
            retrying={results.isFetching}
          />
        ) : results.data.data.length > 0 ? (
          <div className="space-y-8">
            <EventGrid events={results.data.data} onBook={onBook} />
            <Pagination
              meta={results.data.meta}
              onPageChange={goToPage}
              disabled={results.isPlaceholderData}
            />
          </div>
        ) : filtered ? (
          <EmptyState
            icon={SearchX}
            title="No events match your filters"
            description="Try a different name or venue, widen the dates or price range, or clear the filters."
            action={
              <Button variant="outline" onClick={clearAll}>
                Clear all
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={CalendarSearch}
            title="No upcoming events yet"
            description="New events appear here as soon as they are announced. Check back soon."
          />
        )}
      </div>

      {selectedEvent && (
        <BookingDialog key={selectedEvent.id} event={selectedEvent} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
