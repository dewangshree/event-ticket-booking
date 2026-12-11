import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/components/shared/page-header';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { queryKeys } from '@/lib/query/query-keys';
import { listEvents } from '../api';

export default function DiscoverPage() {
  useDocumentTitle('Discover events');
  const events = useQuery({
    queryKey: queryKeys.events.list({ page: 1 }),
    queryFn: ({ signal }) => listEvents({ page: 1 }, signal),
  });
  return (
    <div className="mx-auto max-w-(--container-page) px-4 py-10 sm:px-6">
      <PageHeader eyebrow="Discover" title="Upcoming events" />
      <p className="mt-6 text-muted">{events.data ? `${events.data.meta.total} events` : 'Loading…'}</p>
    </div>
  );
}
