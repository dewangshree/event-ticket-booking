import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { Page, PaginationQueryDto } from '../common/pagination/pagination';
import { CreateEventDto } from './dto/create-event.dto';
import { EventPageDto, EventResponseDto } from './dto/event-response.dto';
import { SearchEventsQueryDto } from './dto/search-events-query.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { AddSeatsDto } from './dto/add-seats.dto';
import { EventsService } from './events.service';

@ApiTags('Events')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'UNAUTHENTICATED' })
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({ type: EventResponseDto })
  @ApiForbiddenResponse({ description: 'FORBIDDEN (admin only)' })
  @ApiConflictResponse({ description: 'EVENT_CODE_TAKEN' })
  create(@Body() dto: CreateEventDto): Promise<EventResponseDto> {
    return this.eventsService.create(dto);
  }

  @Get()
  @ApiOkResponse({ type: EventPageDto, description: 'Upcoming events, soonest first' })
  list(@Query() pagination: PaginationQueryDto): Promise<Page<EventResponseDto>> {
    return this.eventsService.listUpcoming(pagination);
  }

  @Get('search')
  @ApiOkResponse({ type: EventPageDto, description: 'Upcoming events matching all filters' })
  search(@Query() query: SearchEventsQueryDto): Promise<Page<EventResponseDto>> {
    return this.eventsService.search(query);
  }

  @Put(':id')
  @Roles(Role.ADMIN)
  @ApiOkResponse({ type: EventResponseDto })
  @ApiForbiddenResponse({ description: 'FORBIDDEN (admin only)' })
  @ApiNotFoundResponse({ description: 'EVENT_NOT_FOUND' })
  @ApiConflictResponse({ description: 'EVENT_CODE_TAKEN | EVENT_ALREADY_STARTED' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEventDto,
  ): Promise<EventResponseDto> {
    return this.eventsService.update(id, dto);
  }

  @Post(':id/add-seats')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: EventResponseDto, description: 'Event with updated availability' })
  @ApiForbiddenResponse({ description: 'FORBIDDEN (admin only)' })
  @ApiNotFoundResponse({ description: 'EVENT_NOT_FOUND' })
  @ApiConflictResponse({ description: 'EVENT_ALREADY_STARTED' })
  addSeats(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddSeatsDto,
  ): Promise<EventResponseDto> {
    return this.eventsService.addSeats(id, dto.seats);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Event deleted (logically; booking history is kept)' })
  @ApiForbiddenResponse({ description: 'FORBIDDEN (admin only)' })
  @ApiNotFoundResponse({ description: 'EVENT_NOT_FOUND' })
  @ApiConflictResponse({ description: 'EVENT_HAS_ACTIVE_BOOKINGS' })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.eventsService.remove(id);
  }
}
