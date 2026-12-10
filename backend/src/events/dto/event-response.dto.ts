import { ApiProperty } from '@nestjs/swagger';
import { EventCategory } from '@prisma/client';
import { PageMetaDto } from '../../common/pagination/pagination';

export class EventResponseDto {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ example: 'ARIJIT-MUM-2027' }) code: string;
  @ApiProperty({ example: 'Arijit Singh Live' }) name: string;
  @ApiProperty({ example: 'NSCI Dome, Mumbai' }) venue: string;
  @ApiProperty({ enum: EventCategory }) category: EventCategory;
  @ApiProperty({ format: 'date-time' }) startsAt: string;

  @ApiProperty({
    example: '1499.50',
    description: 'Decimal string with 2 places, to avoid floating-point rounding in clients',
  })
  ticketPrice: string;

  @ApiProperty({ example: 500 }) availableSeats: number;
  @ApiProperty({ description: 'No seats left' }) isSoldOut: boolean;
  @ApiProperty({ description: 'Start time has passed; booking is closed' }) hasStarted: boolean;
  @ApiProperty({ format: 'date-time' }) createdAt: string;
  @ApiProperty({ format: 'date-time' }) updatedAt: string;
}

export class EventPageDto {
  @ApiProperty({ type: [EventResponseDto] }) data: EventResponseDto[];
  @ApiProperty({ type: PageMetaDto }) meta: PageMetaDto;
}
