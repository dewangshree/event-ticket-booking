import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { EventForm, type EventFormOutput } from '../components/event-form';
import { emptyEventForm } from '../components/event-form-values';
import { useCreateEvent } from '../hooks';

export default function CreateEventPage() {
  useDocumentTitle('New event');
  const navigate = useNavigate();
  const createEvent = useCreateEvent();

  const submit = async ({ availableSeats, ...values }: EventFormOutput) => {
    const created = await createEvent.mutateAsync({ ...values, availableSeats: availableSeats ?? 0 });
    toast.success('Event created', { description: `${created.name} is now on sale.` });
    await navigate('/admin/events');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Button asChild variant="link" size="sm" className="mb-4">
        <Link to="/admin/events">
          <ArrowLeft aria-hidden />
          Back to events
        </Link>
      </Button>
      <PageHeader
        eyebrow="Admin"
        title="New event"
        description="Customers can book as soon as the event is created."
      />
      <div className="mt-8 rounded-lg border border-line bg-surface p-5 shadow-card sm:p-8">
        <EventForm
          mode="create"
          defaultValues={emptyEventForm}
          submitLabel="Create event"
          onSubmit={submit}
          secondaryAction={
            <Button asChild variant="ghost" size="lg">
              <Link to="/admin/events">Cancel</Link>
            </Button>
          }
        />
      </div>
    </div>
  );
}
