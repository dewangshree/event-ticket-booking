import { PageHeader } from '@/components/shared/page-header';
import { useDocumentTitle } from '@/hooks/use-document-title';

export default function MyBookingsPage() {
  useDocumentTitle('My bookings');
  return (
    <div className="mx-auto max-w-(--container-page) px-4 py-10 sm:px-6">
      <PageHeader eyebrow="Your tickets" title="My bookings" />
    </div>
  );
}
