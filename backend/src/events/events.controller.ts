import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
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
}
