import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { FormAlert, FormField } from '@/components/shared/form-field';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { ApiError } from '@/lib/api/errors';
import type { Event } from '@/lib/api/types';
import { useAddSeats } from '../hooks';
import { addSeatsSchema } from '../schemas';

const seatsLabel = (n: number) => n.toLocaleString('en-IN');

function addSeatsError(error: ApiError) {
  if (error.code === 'EVENT_ALREADY_STARTED')
    return 'Seats cannot be added because this event has already started.';
  if (error.code === 'EVENT_NOT_FOUND') return 'This event no longer exists.';
  return error.message;
}

export function AddSeatsDialog({ event, onClose }: { event: Event; onClose: () => void }) {
  const addSeats = useAddSeats();
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ seats: string }, unknown, { seats: number }>({
    resolver: zodResolver(addSeatsSchema),
    defaultValues: { seats: '' },
  });
  const raw = useWatch({ control, name: 'seats' });
  const extra = /^\d+$/.test(raw.trim()) && Number(raw) >= 1 ? Number(raw) : null;

  const submit = handleSubmit(({ seats }) => {
    if (addSeats.isPending) return;
    addSeats.mutate(
      { id: event.id, seats },
      {
        onSuccess: (updated) => {
          toast.success('Seats added', {
            description: `${updated.name} now has ${seatsLabel(updated.availableSeats)} seats available.`,
          });
          onClose();
        },
      },
    );
  });

  return (
    <Dialog open onOpenChange={(open) => !open && !addSeats.isPending && onClose()}>
      <DialogContent>
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>Add seats</DialogTitle>
            <DialogDescription>{event.name}</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-5">
            <p className="text-sm text-ink">{`${seatsLabel(event.availableSeats)} seats available now`}</p>
            {addSeats.error && <FormAlert>{addSeatsError(addSeats.error)}</FormAlert>}
            <FormField
              label="Seats to add"
              error={errors.seats?.message}
              hint="A whole number. Seats can only be added, not removed."
            >
              {(fieldControl) => (
                <Input
                  {...fieldControl}
                  {...register('seats')}
                  inputMode="numeric"
                  autoComplete="off"
                  autoFocus
                  className="w-40"
                />
              )}
            </FormField>
            <div className="flex items-baseline justify-between rounded-md bg-ivory px-4 py-3">
              <span className="text-sm text-muted">Available after adding</span>
              <span
                data-testid="seats-preview"
                aria-live="polite"
                className="font-display text-xl font-extrabold text-forest"
              >
                {extra === null ? '—' : seatsLabel(event.availableSeats + extra)}
              </span>
            </div>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost" disabled={addSeats.isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" loading={addSeats.isPending}>
              Add seats
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
