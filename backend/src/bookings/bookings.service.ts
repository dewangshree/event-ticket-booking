import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ConflictError, NotFoundError } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-code';
import { Page, PaginationQueryDto, toPage, toSkipTake } from '../common/pagination/pagination';
import { Clock } from '../common/time/clock';
import { PrismaService } from '../database/prisma.service';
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
    if (!event || event.deletedAt) {
      return new NotFoundError(ErrorCode.EVENT_NOT_FOUND, 'Event not found');
    }
    if (event.startsAt <= now) {
      return new ConflictError(ErrorCode.EVENT_ALREADY_STARTED, 'The event has already started');
    }
    if (event.availableSeats === 0) {
      return new ConflictError(ErrorCode.EVENT_SOLD_OUT, 'The event is sold out');
    }
    return new ConflictError(
      ErrorCode.INSUFFICIENT_SEATS,
      `Only ${event.availableSeats} seat(s) available, ${tickets} requested`,
    );
  }
}
