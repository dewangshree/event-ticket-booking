import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Event, UpdateEventRequest } from '@/lib/api/types';
import { useUpdateEvent } from '../hooks';
import { EventForm, type ChangedFields, type EventFormOutput } from './event-form';
import { eventToFormValues } from './event-form-values';

/** PUT accepts any subset of fields, so only what the admin actually changed is sent. */
function changedFields(values: EventFormOutput, changed: ChangedFields): UpdateEventRequest {
  const changes: UpdateEventRequest = {};
  if (changed.code) changes.code = values.code;
  if (changed.name) changes.name = values.name;
  if (changed.venue) changes.venue = values.venue;
  if (changed.category) changes.category = values.category;
  if (changed.startsAt) changes.startsAt = values.startsAt;
  if (changed.ticketPrice) changes.ticketPrice = values.ticketPrice;
  return changes;
}

export function EditEventDialog({ event, onClose }: { event: Event; onClose: () => void }) {
  const update = useUpdateEvent();

  const submit = async (values: EventFormOutput, changed: ChangedFields) => {
    const updated = await update.mutateAsync({ id: event.id, changes: changedFields(values, changed) });
    toast.success('Event updated', { description: updated.name });
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !update.isPending && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit event</DialogTitle>
          <DialogDescription>
            {event.name} · <span className="font-mono">{event.code}</span>
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <EventForm
            mode="edit"
            defaultValues={eventToFormValues(event)}
            submitLabel="Save changes"
            onSubmit={submit}
            secondaryAction={
              <DialogClose asChild>
                <Button variant="ghost" size="lg">
                  Cancel
                </Button>
              </DialogClose>
            }
          />
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
