import { toast } from 'sonner';
import { FormAlert } from '@/components/shared/form-field';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { ApiError } from '@/lib/api/errors';
import type { Event } from '@/lib/api/types';
import { formatDateTime } from '@/lib/datetime';
import { useDeleteEvent } from '../hooks';

function deleteError(error: ApiError) {
  if (error.code === 'EVENT_HAS_ACTIVE_BOOKINGS') {
    return `This event has confirmed bookings, so it cannot be deleted. ${error.message}.`;
  }
  if (error.code === 'EVENT_NOT_FOUND') return 'This event was already deleted.';
  return error.message;
}

export function DeleteEventDialog({ event, onClose }: { event: Event; onClose: () => void }) {
  const remove = useDeleteEvent();

  const confirm = () => {
    if (remove.isPending) return;
    remove.mutate(event.id, {
      onSuccess: () => {
        toast.success('Event deleted', { description: event.name });
        onClose();
      },
    });
  };

  return (
    <AlertDialog open onOpenChange={(open) => !open && !remove.isPending && onClose()}>
      <AlertDialogContent>
        <div className="px-6 pt-6">
          <AlertDialogTitle>Delete this event?</AlertDialogTitle>
          <AlertDialogDescription className="mt-2">
            {`${event.name} (${event.code}) on ${formatDateTime(event.startsAt)} will be removed from listings.`}
          </AlertDialogDescription>
          <p className="mt-3 text-sm text-muted">
            Events with confirmed bookings cannot be deleted. History of cancelled bookings is kept.
          </p>
          {remove.error && (
            <div className="mt-4">
              <FormAlert>{deleteError(remove.error)}</FormAlert>
            </div>
          )}
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 border-t border-line bg-ivory/60 px-6 py-4 sm:flex-row sm:justify-end">
          <AlertDialogCancel asChild>
            <Button variant="ghost" disabled={remove.isPending}>
              Keep event
            </Button>
          </AlertDialogCancel>
          <Button variant="danger" loading={remove.isPending} onClick={confirm}>
            Delete event
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
