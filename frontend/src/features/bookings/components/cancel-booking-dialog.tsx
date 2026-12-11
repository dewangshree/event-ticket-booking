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
import type { Booking } from '@/lib/api/types';
import { formatDateTime } from '@/lib/datetime';
import { formatMoney } from '@/lib/money';
import { useCancelBooking } from '../hooks';

function cancelErrorMessage(error: ApiError): string {
  if (error.outcomeUnknown) {
    return 'We could not confirm the cancellation. Your bookings have been refreshed; check the status before trying again.';
  }
  switch (error.code) {
    case 'BOOKING_ALREADY_CANCELLED':
      return 'This booking has already been cancelled.';
    case 'EVENT_ALREADY_STARTED':
      return 'This event has already started, so the booking can no longer be cancelled.';
    case 'FORBIDDEN':
      return 'You can only cancel your own bookings.';
    case 'BOOKING_NOT_FOUND':
      return 'This booking could not be found.';
    default:
      return error.message;
  }
}

interface CancelBookingDialogProps {
  booking: Booking;
  onClose: () => void;
}

export function CancelBookingDialog({ booking, onClose }: CancelBookingDialogProps) {
  const cancel = useCancelBooking();
  const tickets = `${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'}`;

  const confirm = () => {
    if (cancel.isPending) return;
    cancel.mutate(booking.id, {
      onSuccess: () => {
        toast.success('Booking cancelled', {
          description: `${tickets} for ${booking.event.name} released.`,
        });
        onClose();
      },
    });
  };

  return (
    <AlertDialog open onOpenChange={(open) => !open && !cancel.isPending && onClose()}>
      <AlertDialogContent>
        <div className="px-6 pt-6">
          <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
          <AlertDialogDescription className="mt-2">
            {`${tickets} for ${booking.event.name} on ${formatDateTime(booking.event.startsAt)}. `}
            The seats go back on sale and this cannot be undone.
          </AlertDialogDescription>
          <p className="mt-3 text-sm text-ink">
            Booking total: <span className="font-semibold">{formatMoney(booking.totalPrice)}</span>
          </p>
          {cancel.error && (
            <div className="mt-4">
              <FormAlert>{cancelErrorMessage(cancel.error)}</FormAlert>
            </div>
          )}
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 border-t border-line bg-ivory/60 px-6 py-4 sm:flex-row sm:justify-end">
          <AlertDialogCancel asChild>
            <Button variant="ghost" disabled={cancel.isPending}>
              Keep booking
            </Button>
          </AlertDialogCancel>
          <Button variant="danger" loading={cancel.isPending} onClick={confirm}>
            Yes, cancel booking
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
