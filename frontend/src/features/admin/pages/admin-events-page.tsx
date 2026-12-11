import { CalendarPlus, CalendarX2, Search } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useDocumentTitle } from '@/hooks/use-document-title';
import type { Event } from '@/lib/api/types';
import { AddSeatsDialog } from '../components/add-seats-dialog';
import { DeleteEventDialog } from '../components/delete-event-dialog';
import { EditEventDialog } from '../components/edit-event-dialog';
import { EventsTable, type EventAction } from '../components/events-table';
import { useAdminEvents } from '../hooks';

type Selection = { action: EventAction; event: Event } | null;

export default function AdminEventsPage() {
  useDocumentTitle('Event management');
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const [term, setTerm] = useState('');
  const debouncedTerm = useDebouncedValue(term, 300);
  const events = useAdminEvents(debouncedTerm.trim() ? 1 : page, debouncedTerm);
  const [selection, setSelection] = useState<Selection>(null);
  const onAction = useCallback((action: EventAction, event: Event) => setSelection({ action, event }), []);
  const close = useCallback(() => setSelection(null), []);

  return (
    <div className="mx-auto max-w-(--container-page) px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Admin"
        title="Event management"
        description="Create, update and remove upcoming events, and release more seats. Past events are not listed by the API."
        actions={
          <Button asChild>
            <Link to="/admin/events/new">
              <CalendarPlus aria-hidden />
              New event
            </Link>
          </Button>
        }
      />

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
          />
          <Input
            type="search"
            aria-label="Search events"
            placeholder="Search by event name"
            value={term}
            maxLength={150}
            onChange={(e) => setTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <p aria-live="polite" className="text-sm text-muted">
          {events.data && `${events.data.meta.total.toLocaleString('en-IN')} upcoming`}
          {events.isFetching && !events.isPending && ' · updating…'}
        </p>
      </div>

      <div className="mt-4">
        {events.isPending ? (
          <div role="status" aria-label="Loading events" className="space-y-2">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : events.isError && !events.data ? (
          <ErrorState
            error={events.error}
            onRetry={() => void events.refetch()}
            retrying={events.isFetching}
          />
        ) : events.data.data.length === 0 ? (
          <EmptyState
            icon={CalendarX2}
            title={debouncedTerm.trim() ? 'No events match that name' : 'No upcoming events'}
            description={
              debouncedTerm.trim()
                ? 'Try a shorter or different search.'
                : 'Create the first event to put it on sale.'
            }
            action={
              !debouncedTerm.trim() && (
                <Button asChild>
                  <Link to="/admin/events/new">New event</Link>
                </Button>
              )
            }
          />
        ) : (
          <div className="space-y-6">
            <EventsTable events={events.data.data} onAction={onAction} />
            <Pagination
              meta={events.data.meta}
              disabled={events.isPlaceholderData}
              onPageChange={(next) => setSearchParams(next > 1 ? { page: String(next) } : {})}
            />
          </div>
        )}
      </div>

      {selection?.action === 'edit' && (
        <EditEventDialog key={selection.event.id} event={selection.event} onClose={close} />
      )}
      {selection?.action === 'add-seats' && (
        <AddSeatsDialog key={selection.event.id} event={selection.event} onClose={close} />
      )}
      {selection?.action === 'delete' && (
        <DeleteEventDialog key={selection.event.id} event={selection.event} onClose={close} />
      )}
    </div>
  );
}
