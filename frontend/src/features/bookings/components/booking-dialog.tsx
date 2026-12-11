import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarDays, CircleCheck, MapPin, Minus, Plus, Ticket } from 'lucide-react';
import { useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router';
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
import type { Booking, Event } from '@/lib/api/types';
import { formatDateTime } from '@/lib/datetime';
import { formatMoney, formatPrice, multiplyMoney } from '@/lib/money';
import { bookingReference } from '../format';
import { useBookEvent } from '../hooks';
import { ticketQuantitySchema, type TicketQuantityInput, type TicketQuantityOutput } from '../schemas';

interface BookingDialogProps {
  /** Latest known event data; refreshed from the list while the dialog is open. */
  event: Event;
  onClose: () => void;
}

export function BookingDialog({ event, onClose }: BookingDialogProps) {
  const booking = useBookEvent();

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        {booking.data ? (
          <BookingConfirmation booking={booking.data} eventName={event.name} />
        ) : (
          <BookingForm
            event={event}
            pending={booking.isPending}
            error={booking.error}
            onSubmit={(tickets) => booking.mutate({ eventId: event.id, tickets })}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface BookingFormProps {
  event: Event;
  pending: boolean;
  error: ApiError | null;
  onSubmit: (tickets: number) => void;
}

function BookingForm({ event, pending, error, onSubmit }: BookingFormProps) {
  const seats = event.availableSeats;
  const schema = useMemo(() => ticketQuantitySchema(seats), [seats]);
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isValid },
  } = useForm<TicketQuantityInput, unknown, TicketQuantityOutput>({
    resolver: zodResolver(schema),
    mode: 'onChange',
    defaultValues: { tickets: '1' },
  });

  const raw = useWatch({ control, name: 'tickets' });
  const quantity = /^\d+$/.test(raw.trim()) ? Number(raw) : null;
  const total =
    quantity !== null && quantity >= 1 && quantity <= seats
      ? multiplyMoney(event.ticketPrice, quantity)
      : null;

  const step = (delta: number) => {
    const next = Math.min(Math.max((quantity ?? 0) + delta, 1), Math.max(seats, 1));
    setValue('tickets', String(next), { shouldValidate: true });
  };

  // INSUFFICIENT_SEATS belongs to the quantity field; other failures are form-level.
  const seatsError = error?.code === 'INSUFFICIENT_SEATS' ? error.message : undefined;
  const ticketsError = errors.tickets?.message ?? seatsError;

  return (
    <form
      noValidate
      onSubmit={handleSubmit(({ tickets }) => {
        if (!pending) onSubmit(tickets);
      })}
    >
      <DialogHeader>
        <DialogTitle>Book tickets</DialogTitle>
      </DialogHeader>
      <DialogBody className="space-y-5">
        <div className="rounded-md border border-line bg-ivory p-4">
          <p className="font-display text-lg font-bold text-forest">{event.name}</p>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            <li className="flex items-start gap-2">
              <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>{event.venue}</span>
            </li>
            <li className="flex items-center gap-2">
              <CalendarDays aria-hidden className="size-4 shrink-0" />
              <time dateTime={event.startsAt}>{formatDateTime(event.startsAt)}</time>
            </li>
            <li className="flex items-center gap-2">
              <Ticket aria-hidden className="size-4 shrink-0" />
              <span>{`${seats.toLocaleString('en-IN')} ${seats === 1 ? 'seat' : 'seats'} available`}</span>
            </li>
          </ul>
          <p className="mt-3 text-sm font-semibold text-ink">{`${formatPrice(event.ticketPrice)} per ticket`}</p>
        </div>

        {error && !seatsError && <BookingErrorMessage error={error} />}

        <FormField
          label="Number of tickets"
          error={ticketsError}
          hint={`Between 1 and ${seats.toLocaleString('en-IN')}.`}
        >
          {(fieldControl) => (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                aria-label="Decrease tickets"
                disabled={pending || quantity === null || quantity <= 1}
                onClick={() => step(-1)}
              >
                <Minus aria-hidden />
              </Button>
              <Input
                {...fieldControl}
                aria-invalid={Boolean(ticketsError)}
                {...register('tickets')}
                inputMode="numeric"
                autoComplete="off"
                className="w-24 text-center text-base font-semibold"
                readOnly={pending}
              />
              <Button
                variant="outline"
                size="icon"
                aria-label="Increase tickets"
                disabled={pending || (quantity ?? 0) >= seats}
                onClick={() => step(1)}
              >
                <Plus aria-hidden />
              </Button>
            </div>
          )}
        </FormField>

        <div className="flex items-baseline justify-between border-t border-dashed border-line-strong pt-4">
          <span className="text-sm text-muted">Total</span>
          <span
            data-testid="booking-total"
            aria-live="polite"
            className="font-display text-2xl font-extrabold text-forest"
          >
            {total === null ? '—' : formatMoney(total)}
          </span>
        </div>
        <p className="text-xs text-muted">
          The price is confirmed by VenuePass when you book. No payment is taken in this demo.
        </p>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost" disabled={pending}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" loading={pending} disabled={!isValid}>
          Confirm booking
        </Button>
      </DialogFooter>
    </form>
  );
}

function BookingErrorMessage({ error }: { error: ApiError }) {
  if (error.outcomeUnknown) {
    return (
      <FormAlert>
        We could not confirm whether your booking went through. Please check{' '}
        <Link to="/bookings" className="font-semibold underline">
          My bookings
        </Link>{' '}
        before trying again.
      </FormAlert>
    );
  }
  switch (error.code) {
    case 'EVENT_SOLD_OUT':
      return <FormAlert>This event has just sold out. Seat counts have been refreshed.</FormAlert>;
    case 'EVENT_ALREADY_STARTED':
      return <FormAlert>Booking has closed because this event has already started.</FormAlert>;
    case 'EVENT_NOT_FOUND':
      return <FormAlert>This event is no longer available.</FormAlert>;
    default:
      return <FormAlert>{error.message}</FormAlert>;
  }
}

function BookingConfirmation({ booking, eventName }: { booking: Booking; eventName: string }) {
  return (
    <>
      <DialogHeader className="items-center pr-6 text-center">
        <span className="mb-2 inline-flex size-12 items-center justify-center rounded-full bg-success-soft text-primary">
          <CircleCheck aria-hidden className="size-6" />
        </span>
        <DialogTitle>Booking confirmed</DialogTitle>
        <DialogDescription>
          {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} for {eventName}
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <dl className="divide-y divide-dashed divide-line-strong rounded-md border border-line bg-ivory text-sm">
          <ConfirmationRow label="Reference" value={bookingReference(booking.id)} mono />
          <ConfirmationRow label="Tickets" value={String(booking.tickets)} />
          <ConfirmationRow label="Price per ticket" value={formatMoney(booking.unitPrice)} />
          <ConfirmationRow label="Total" value={formatMoney(booking.totalPrice)} strong />
          <ConfirmationRow label="Booked" value={formatDateTime(booking.bookedAt)} />
        </dl>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Done</Button>
        </DialogClose>
        <Button asChild>
          <Link to="/bookings">View my bookings</Link>
        </Button>
      </DialogFooter>
    </>
  );
}

function ConfirmationRow({
  label,
  value,
  strong = false,
  mono = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-2.5">
      <dt className="text-muted">{label}</dt>
      <dd
        className={
          strong
            ? 'font-display text-lg font-extrabold text-forest'
            : mono
              ? 'font-mono font-semibold tracking-wider'
              : 'font-medium'
        }
      >
        {value}
      </dd>
    </div>
  );
}
