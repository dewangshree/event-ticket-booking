import { Event } from '@prisma/client';
import { AppException, ConflictError, NotFoundError } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-code';

export const eventNotFound = (): NotFoundError =>
  new NotFoundError(ErrorCode.EVENT_NOT_FOUND, 'Event not found');

export const eventAlreadyStarted = (): ConflictError =>
  new ConflictError(ErrorCode.EVENT_ALREADY_STARTED, 'The event has already started');

/**
 * Why an event cannot be changed or booked any more, or `null` if it is still open.
 * Used to explain why a guarded (conditional) write matched no row.
 */
export function closedEventReason(
  event: Pick<Event, 'deletedAt' | 'startsAt'> | null,
  now: Date,
): AppException | null {
  if (!event || event.deletedAt) return eventNotFound();
  if (event.startsAt.getTime() <= now.getTime()) return eventAlreadyStarted();
  return null;
}
