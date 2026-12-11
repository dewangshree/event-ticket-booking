import { z } from '@/lib/validation/zod';

/**
 * Ticket quantity as typed. Mirrors the backend rule: a whole number from 1 to the seats
 * currently available. The backend re-checks availability atomically when booking.
 */
export function ticketQuantitySchema(availableSeats: number) {
  return z.object({
    tickets: z
      .string()
      .trim()
      .min(1, { error: 'Enter the number of tickets' })
      .regex(/^\d+$/, { error: 'Enter a whole number of tickets' })
      .transform(Number)
      .refine((n) => n >= 1, { error: 'Choose at least 1 ticket' })
      .refine((n) => n <= availableSeats, {
        error: `Only ${availableSeats} ${availableSeats === 1 ? 'seat is' : 'seats are'} available`,
      }),
  });
}

export type TicketQuantityInput = z.input<ReturnType<typeof ticketQuantitySchema>>;
export type TicketQuantityOutput = z.output<ReturnType<typeof ticketQuantitySchema>>;
