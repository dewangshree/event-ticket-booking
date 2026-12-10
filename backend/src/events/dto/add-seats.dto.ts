import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';
import { MAX_SEATS } from './create-event.dto';

export class AddSeatsDto {
  @ApiProperty({ example: 50, minimum: 1, description: 'Whole number of seats to add' })
  @IsInt({ message: 'seats must be a whole number' })
  @Min(1)
  @Max(MAX_SEATS)
  seats: number;
}
