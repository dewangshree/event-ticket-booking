import { ApiProperty } from '@nestjs/swagger';
import { EventCategory } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsNumber,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../../common/validation/transformers';

export const MAX_TICKET_PRICE = 1_000_000;
export const MAX_SEATS = 1_000_000;

export class CreateEventDto {
  @ApiProperty({
    example: 'ARIJIT-MUM-2027',
    description: 'Unique, case-insensitive code (stored upper-case). Letters, digits and dashes.',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @Matches(/^[A-Z0-9][A-Z0-9-]{1,38}[A-Z0-9]$/, {
    message: 'code must be 3-40 characters of letters, digits and dashes',
  })
  code: string;

  @ApiProperty({ example: 'Arijit Singh Live', maxLength: 150 })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @ApiProperty({ example: 'NSCI Dome, Mumbai', maxLength: 150 })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  venue: string;

  @ApiProperty({ enum: EventCategory, example: EventCategory.CONCERT })
  @IsEnum(EventCategory)
  category: EventCategory;

  @ApiProperty({
    format: 'date-time',
    example: '2027-02-14T19:30:00.000Z',
    description: 'ISO-8601 date-time with offset; must be in the future. Stored in UTC.',
  })
  @IsISO8601({ strict: true, strictSeparator: true })
  startsAt: string;

  @ApiProperty({ example: 1499.5, minimum: 0, description: 'Up to 2 decimal places' })
  @IsNumber({ maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false })
  @Min(0)
  @Max(MAX_TICKET_PRICE)
  ticketPrice: number;

  @ApiProperty({ example: 500, minimum: 0 })
  @IsInt()
  @Min(0)
  @Max(MAX_SEATS)
  availableSeats: number;
}
