import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ConflictError, ValidationError } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-code';
import { Page, PaginationQueryDto, toPage, toSkipTake } from '../common/pagination/pagination';
import { Clock } from '../common/time/clock';
import { PrismaService } from '../database/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { EventResponseDto } from './dto/event-response.dto';
import { toEventResponse } from './event.mapper';
import { buildEventSearchWhere } from './event-search';
import { SearchEventsQueryDto } from './dto/search-events-query.dto';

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
