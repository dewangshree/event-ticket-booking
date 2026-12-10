import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthenticatedUser } from '../auth/authenticated-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Page, PaginationQueryDto } from '../common/pagination/pagination';
import { BookingsService } from './bookings.service';
import { BookingPageDto, BookingResponseDto } from './dto/booking-response.dto';
import { CreateBookingDto } from './dto/create-booking.dto';

@ApiTags('Bookings')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'UNAUTHENTICATED' })
@Controller()
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post('events/:id/book')
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({ type: BookingResponseDto })
  @ApiNotFoundResponse({ description: 'EVENT_NOT_FOUND' })
  @ApiConflictResponse({
    description: 'EVENT_SOLD_OUT | INSUFFICIENT_SEATS | EVENT_ALREADY_STARTED',
  })
  book(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) eventId: string,
    @Body() dto: CreateBookingDto,
  ): Promise<BookingResponseDto> {
    return this.bookingsService.book(user.id, eventId, dto.tickets);
  }

  @Post('bookings/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: BookingResponseDto, description: 'The cancelled booking' })
  @ApiForbiddenResponse({ description: 'FORBIDDEN (not your booking)' })
  @ApiNotFoundResponse({ description: 'BOOKING_NOT_FOUND' })
  @ApiConflictResponse({ description: 'BOOKING_ALREADY_CANCELLED | EVENT_ALREADY_STARTED' })
  cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) bookingId: string,
  ): Promise<BookingResponseDto> {
    return this.bookingsService.cancel(user.id, bookingId);
  }

  @Get('bookings/me')
  @ApiOkResponse({ type: BookingPageDto, description: 'Your bookings, newest first' })
  mine(
    @CurrentUser() user: AuthenticatedUser,
    @Query() pagination: PaginationQueryDto,
  ): Promise<Page<BookingResponseDto>> {
    return this.bookingsService.listForUser(user.id, pagination);
  }
}
