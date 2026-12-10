import { Injectable } from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { ConflictError, ValidationError } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-code';
import { Page, PaginationQueryDto, toPage, toSkipTake } from '../common/pagination/pagination';
import { Clock } from '../common/time/clock';
import { PrismaService } from '../database/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { EventResponseDto } from './dto/event-response.dto';
import { closedEventReason, eventNotFound } from './event-availability';
import { toEventResponse } from './event.mapper';
import { buildEventSearchWhere } from './event-search';
import { SearchEventsQueryDto } from './dto/search-events-query.dto';
import { UpdateEventDto } from './dto/update-event.dto';

/** Upcoming = not deleted and not yet started. Shared by listing and search. */
export const upcomingEventsWhere = (now: Date): Prisma.EventWhereInput => ({
  deletedAt: null,
  startsAt: { gt: now },
});

const SOONEST_FIRST: Prisma.EventOrderByWithRelationInput[] = [{ startsAt: 'asc' }, { id: 'asc' }];

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  async create(dto: CreateEventDto): Promise<EventResponseDto> {
    const now = this.clock.now();
    const startsAt = new Date(dto.startsAt);
    if (startsAt <= now) throw new ValidationError('startsAt must be in the future');

    const event = await this.withUniqueCode(() =>
      this.prisma.event.create({
        data: {
          code: dto.code,
          name: dto.name,
          venue: dto.venue,
          category: dto.category,
          startsAt,
          ticketPrice: new Prisma.Decimal(dto.ticketPrice),
          availableSeats: dto.availableSeats,
        },
      }),
    );
    return toEventResponse(event, now);
  }

  /**
   * Updates details of a live, not-yet-started event. The guarded `update` (id + not
   * deleted + not started) is a single atomic statement, so it cannot race with deletion.
   */
  async update(id: string, dto: UpdateEventDto): Promise<EventResponseDto> {
    const now = this.clock.now();
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new ValidationError('Provide at least one field to update');
    }
    const startsAt = dto.startsAt ? new Date(dto.startsAt) : undefined;
    if (startsAt && startsAt <= now) throw new ValidationError('startsAt must be in the future');

    try {
      const event = await this.withUniqueCode(() =>
        this.prisma.event.update({
          where: { id, deletedAt: null, startsAt: { gt: now } },
          data: {
            code: dto.code,
            name: dto.name,
            venue: dto.venue,
            category: dto.category,
            startsAt,
            ticketPrice:
              dto.ticketPrice === undefined ? undefined : new Prisma.Decimal(dto.ticketPrice),
          },
        }),
      );
      return toEventResponse(event, now);
    } catch (error) {
      if (isRecordNotFound(error)) throw await this.explainUnavailable(id, now);
      throw error;
    }
  }

  /**
   * Adds inventory with an atomic increment (`available_seats = available_seats + n`),
   * so concurrent additions, bookings and cancellations never lose updates.
   * Policy: seats can only be added to live events that have not started.
   */
  async addSeats(id: string, seats: number): Promise<EventResponseDto> {
    const now = this.clock.now();
    const [event] = await this.prisma.event.updateManyAndReturn({
      where: { id, deletedAt: null, startsAt: { gt: now } },
      data: { availableSeats: { increment: seats } },
    });
    if (!event) throw await this.explainUnavailable(id, now);
    return toEventResponse(event, now);
  }

  /**
   * Logical deletion: the row stays so bookings keep a valid foreign key and history.
   * Refused while confirmed bookings exist (customers would silently lose tickets).
   *
   * Race-free with booking: the first statement row-locks the event. A concurrent
   * booking either committed before (and is counted here, so deletion is refused) or
   * waits for this transaction and then sees `deleted_at` set (and gets 404).
   */
  async remove(id: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const [deleted] = await tx.event.updateManyAndReturn({
        where: { id, deletedAt: null },
        data: { deletedAt: this.clock.now() },
      });
      if (!deleted) throw eventNotFound();

      const activeBookings = await tx.booking.count({
        where: { eventId: id, status: BookingStatus.CONFIRMED },
      });
      if (activeBookings > 0) {
        throw new ConflictError(
          ErrorCode.EVENT_HAS_ACTIVE_BOOKINGS,
          `The event has ${activeBookings} confirmed booking(s) and cannot be deleted`,
        );
      }
    });
  }

  listUpcoming(pagination: PaginationQueryDto): Promise<Page<EventResponseDto>> {
    return this.findPage(upcomingEventsWhere(this.clock.now()), pagination);
  }

  search(query: SearchEventsQueryDto): Promise<Page<EventResponseDto>> {
    return this.findPage(buildEventSearchWhere(query, this.clock.now()), query);
  }

  private async findPage(
    where: Prisma.EventWhereInput,
    pagination: PaginationQueryDto,
  ): Promise<Page<EventResponseDto>> {
    const now = this.clock.now();
    const [events, total] = await this.prisma.$transaction([
      this.prisma.event.findMany({ where, orderBy: SOONEST_FIRST, ...toSkipTake(pagination) }),
      this.prisma.event.count({ where }),
    ]);
    return toPage(
      events.map((event) => toEventResponse(event, now)),
      total,
      pagination,
    );
  }

  /** Explains why a guarded write on an event matched no row. */
  private async explainUnavailable(id: string, now: Date): Promise<Error> {
    const event = await this.prisma.event.findUnique({ where: { id } });
    return (
      closedEventReason(event, now) ??
      new ConflictError(ErrorCode.CONFLICT, 'The event was modified concurrently, retry')
    );
  }

  /** Translates the unique-index violation (also raised under concurrent writes) into a 409. */
  private async withUniqueCode<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictError(
          ErrorCode.EVENT_CODE_TAKEN,
          'An event with this code already exists',
        );
      }
      throw error;
    }
  }
}

function isRecordNotFound(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025';
}
