import { ApiProperty } from '@nestjs/swagger';
import { BookingStatus, EventCategory } from '@prisma/client';
import { PageMetaDto } from '../../common/pagination/pagination';

export class BookedEventDto {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() code: string;
  @ApiProperty() name: string;
  @ApiProperty() venue: string;
  @ApiProperty({ enum: EventCategory }) category: EventCategory;
  @ApiProperty({ format: 'date-time' }) startsAt: string;
}

export class BookingResponseDto {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ type: BookedEventDto }) event: BookedEventDto;
  @ApiProperty({ example: 2 }) tickets: number;
  @ApiProperty({ example: '2500.00', description: 'Ticket price at booking time' })
  unitPrice: string;
  @ApiProperty({ example: '5000.00' }) totalPrice: string;
  @ApiProperty({ enum: BookingStatus }) status: BookingStatus;
  @ApiProperty({ format: 'date-time' }) bookedAt: string;
  @ApiProperty({ format: 'date-time', nullable: true, type: String })
  cancelledAt: string | null;
  @ApiProperty({ description: 'Confirmed and the event has not started yet' })
  canCancel: boolean;
}

export class BookingPageDto {
  @ApiProperty({ type: [BookingResponseDto] }) data: BookingResponseDto[];
  @ApiProperty({ type: PageMetaDto }) meta: PageMetaDto;
}
