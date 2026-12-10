import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';
import { MAX_SEATS } from '../../events/dto/create-event.dto';

/** Only the quantity comes from the client; prices are always read from the database. */
export class CreateBookingDto {
  @ApiProperty({ example: 2, minimum: 1, description: 'Whole number of tickets to book' })
  @IsInt({ message: 'tickets must be a whole number' })
  @Min(1)
  @Max(MAX_SEATS)
  tickets: number;
}
