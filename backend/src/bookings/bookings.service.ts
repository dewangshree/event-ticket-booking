import { HttpStatus, Injectable } from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { AppException, ConflictError, NotFoundError } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-code';
import { Page, PaginationQueryDto, toPage, toSkipTake } from '../common/pagination/pagination';
import { Clock } from '../common/time/clock';
import { PrismaService } from '../database/prisma.service';
import {
  closedEventReason,
  eventAlreadyStarted,
  eventNotFound,
} from '../events/event-availability';
import { toBookingResponse } from './booking.mapper';
import { BookingResponseDto } from './dto/booking-response.dto';
import { calculateTotalPrice } from './pricing';

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  /**
   * Books tickets atomically.
   *
   * Concurrency strategy: the seat deduction is ONE conditional UPDATE
   *   UPDATE events SET available_seats = available_seats - n
   *   WHERE id = ? AND deleted_at IS NULL AND starts_at > now AND available_seats >= n
   * PostgreSQL row-locks the event, and a concurrent request waiting on that lock
   * re-checks the WHERE clause against the committed row, so seats can never be
   * oversold, whatever the number of API instances. The booking insert runs in the
   * same transaction: if it fails, the deduction is rolled back.
   */
  async book(userId: string, eventId: string, tickets: number): Promise<BookingResponseDto> {
    const now = this.clock.now();
    return this.prisma.$transaction(async (tx) => {
      const [event] = await tx.event.updateManyAndReturn({
        where: {
          id: eventId,
          deletedAt: null,
          startsAt: { gt: now },
          availableSeats: { gte: tickets },
        },
        data: { availableSeats: { decrement: tickets } },
      });
      if (!event) throw await this.explainRejectedBooking(tx, eventId, tickets, now);

      const booking = await tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          unitPrice: event.ticketPrice,
          totalPrice: calculateTotalPrice(event.ticketPrice, tickets),
          bookedAt: now,
        },
        include: { event: true },
      });
      return toBookingResponse(booking, now);
    });
  }

  /**
   * Cancels a booking and returns its tickets to the event, atomically.
   *
   * Double-restoration is impossible: the status flip is a compare-and-set
   * (UPDATE ... WHERE id = ? AND status = 'CONFIRMED'). Of two concurrent requests,
   * the second blocks on the row lock, then matches zero rows and is rejected, so the
   * seat increment runs exactly once. Both writes share one transaction.
   *
   * The start-time check uses the event as read: an admin can only move an upcoming
   * event to another future instant, so a booking seen as cancellable stays so.
   */
  async cancel(userId: string, bookingId: string): Promise<BookingResponseDto> {
    const now = this.clock.now();
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });
      if (!booking) throw new NotFoundError(ErrorCode.BOOKING_NOT_FOUND, 'Booking not found');
      if (booking.userId !== userId) {
        throw new AppException(
          HttpStatus.FORBIDDEN,
          ErrorCode.FORBIDDEN,
          'Only the user who made a booking can cancel it',
        );
      }
      if (booking.status === BookingStatus.CANCELLED) throw bookingAlreadyCancelled();
      if (booking.event.startsAt <= now) throw eventAlreadyStarted();

      const { count } = await tx.booking.updateMany({
        where: { id: bookingId, status: BookingStatus.CONFIRMED },
        data: { status: BookingStatus.CANCELLED, cancelledAt: now },
      });
      if (count === 0) throw bookingAlreadyCancelled();

      const event = await tx.event.update({
        where: { id: booking.eventId },
        data: { availableSeats: { increment: booking.tickets } },
      });
      return toBookingResponse(
        { ...booking, status: BookingStatus.CANCELLED, cancelledAt: now, event },
        now,
      );
    });
  }

  async listForUser(
    userId: string,
    pagination: PaginationQueryDto,
  ): Promise<Page<BookingResponseDto>> {
    const now = this.clock.now();
    const where: Prisma.BookingWhereInput = { userId };
    const [bookings, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        include: { event: true },
        orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
        ...toSkipTake(pagination),
      }),
      this.prisma.booking.count({ where }),
    ]);
    return toPage(
      bookings.map((booking) => toBookingResponse(booking, now)),
      total,
      pagination,
    );
  }

  private async explainRejectedBooking(
    tx: Prisma.TransactionClient,
    eventId: string,
    tickets: number,
    now: Date,
  ): Promise<Error> {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    const closed = closedEventReason(event, now);
    if (closed || !event) return closed ?? eventNotFound();
    if (event.availableSeats === 0) {
      return new ConflictError(ErrorCode.EVENT_SOLD_OUT, 'The event is sold out');
    }
    return new ConflictError(
      ErrorCode.INSUFFICIENT_SEATS,
      `Only ${event.availableSeats} seat(s) available, ${tickets} requested`,
    );
  }
}

function bookingAlreadyCancelled(): ConflictError {
  return new ConflictError(
    ErrorCode.BOOKING_ALREADY_CANCELLED,
    'This booking has already been cancelled',
  );
}
