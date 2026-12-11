import Decimal from 'decimal.js';
import { z } from '@/lib/validation/zod';
import { EVENT_CATEGORIES, type EventCategory } from '@/lib/api/types';
import { fromLocalInputValue } from '@/lib/datetime';
import { requiredText } from '@/lib/validation/common';

/** Limits mirror backend/src/events/dto/create-event.dto.ts. */
export const MAX_TICKET_PRICE = 1_000_000;
export const MAX_SEATS = 1_000_000;
const CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]{1,38}[A-Za-z0-9]$/;

const isCategory = (value: string): value is EventCategory =>
  (EVENT_CATEGORIES as readonly string[]).includes(value);

const codeField = z
  .string()
  .trim()
  .min(1, { error: 'Enter an event code' })
  .regex(CODE_PATTERN, {
    error: 'Use 3–40 letters, numbers or dashes, starting and ending with a letter or number',
  })
  .transform((code) => code.toUpperCase());

const categoryField = z.string().refine(isCategory, { error: 'Choose a category' });

/** Runs a validator that returns the first problem (or nothing) as a single Zod issue. */
const firstProblem =
  (validate: (value: string) => string | undefined) => (value: string, ctx: z.RefinementCtx) => {
    const message = validate(value);
    if (message) ctx.addIssue({ code: 'custom', message });
  };

export function startsAtProblem(value: string, now: number = Date.now()): string | undefined {
  if (!value) return 'Choose the date and time';
  const iso = fromLocalInputValue(value);
  if (!iso) return 'Enter a valid date and time';
  if (new Date(iso).getTime() <= now) return 'The event must start in the future';
  return undefined;
}

/** Money typed as text, checked with decimal.js so precision rules match the backend exactly. */
export function ticketPriceProblem(value: string): string | undefined {
  if (!value) return 'Enter the ticket price';
  if (!/^-?\d+(\.\d+)?$/.test(value)) return 'Enter a valid amount';
  const amount = new Decimal(value);
  if (amount.isNegative()) return 'Enter a price of 0 or more';
  if (amount.decimalPlaces() > 2) return 'Use at most 2 decimal places';
  if (amount.greaterThan(MAX_TICKET_PRICE)) return 'Price cannot exceed ₹10,00,000';
  return undefined;
}

export function seatsProblem(value: string): string | undefined {
  if (!value) return 'Enter the number of seats';
  if (!/^\d+$/.test(value)) return 'Enter a whole number of seats';
  if (Number(value) > MAX_SEATS) return 'Seats cannot exceed 10,00,000';
  return undefined;
}

export function seatsToAddProblem(value: string): string | undefined {
  if (!value) return 'Enter the number of seats to add';
  if (!/^\d+$/.test(value)) return 'Enter a whole number of seats';
  const seats = Number(value);
  if (seats < 1) return 'Add at least 1 seat';
  if (seats > MAX_SEATS) return 'Add at most 10,00,000 seats at a time';
  return undefined;
}

const startsAtField = z
  .string()
  .superRefine(firstProblem((value) => startsAtProblem(value)))
  .transform((value) => fromLocalInputValue(value) ?? value);
const ticketPriceField = z.string().trim().superRefine(firstProblem(ticketPriceProblem)).transform(Number);
const seatsField = z.string().trim().superRefine(firstProblem(seatsProblem)).transform(Number);

const baseShape = {
  code: codeField,
  name: requiredText('Enter the event name', 150),
  venue: requiredText('Enter the venue', 150),
  category: categoryField,
  startsAt: startsAtField,
  ticketPrice: ticketPriceField,
};

export const createEventSchema = z.object({ ...baseShape, availableSeats: seatsField });
/** Seats are not editable here: the backend only changes availability through add-seats. */
export const editEventSchema = z.object(baseShape);

/** Raw form values (everything is text until validated). */
export interface EventFormValues {
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: string;
  availableSeats?: string;
}

export const addSeatsSchema = z.object({
  seats: z.string().trim().superRefine(firstProblem(seatsToAddProblem)).transform(Number),
});
