import { ApiPropertyOptional } from '@nestjs/swagger';
import { EventCategory } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsISO8601, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination/pagination';
import { Trim } from '../../common/validation/transformers';
import { EventSearchCriteria } from '../event-search';

export class SearchEventsQueryDto extends PaginationQueryDto implements EventSearchCriteria {
  @ApiPropertyOptional({ description: 'Case-insensitive substring of the event name' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(150)
  name?: string;

  @ApiPropertyOptional({ description: 'Case-insensitive substring of the venue' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(150)
  venue?: string;

  @ApiPropertyOptional({ enum: EventCategory })
  @IsOptional()
  @IsEnum(EventCategory)
  category?: EventCategory;

  @ApiPropertyOptional({
    format: 'date-time',
    description: 'Only events starting at or after this instant (ISO-8601)',
  })
  @IsOptional()
  @IsISO8601({ strict: true })
  from?: string;

  @ApiPropertyOptional({
    format: 'date-time',
    description: 'Only events starting at or before this instant (ISO-8601)',
  })
  @IsOptional()
  @IsISO8601({ strict: true })
  to?: string;

  @ApiPropertyOptional({ minimum: 0, description: 'Inclusive minimum ticket price' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false })
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({ minimum: 0, description: 'Inclusive maximum ticket price' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false })
  @Min(0)
  maxPrice?: number;
}
