import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

import { CITIES } from '../../dictionaries/cities.js';
import {
  Currency,
  LivingWith,
  MoveInPeriod,
  RoomOption,
} from '../../generated/prisma/enums.js';
import { MAX_BUDGET, MAX_DISTRICTS } from './listing.dto.js';

export const FEED_PAGE_SIZE = 20;
export const MAX_FEED_PAGE = 500;

export const FEED_SORTS = ['newest', 'budget_asc', 'budget_desc'] as const;
export type FeedSort = (typeof FEED_SORTS)[number];

export const PETS_FILTERS = ['with', 'without'] as const;
export type PetsFilter = (typeof PETS_FILTERS)[number];

const toList = ({ value }: { value: unknown }): unknown => {
  const parts = Array.isArray(value) ? value : [value];

  if (parts.some((part) => typeof part !== 'string')) {
    return value;
  }

  return [
    ...new Set(
      (parts as string[])
        .flatMap((part) => part.split(','))
        .map((part) => part.trim())
        .filter(Boolean),
    ),
  ];
};

export class FeedQueryDto {
  @ApiPropertyOptional({ enum: CITIES.map((city) => city.key) })
  @IsOptional()
  @IsIn(CITIES.map((city) => city.key))
  city?: string;

  @ApiPropertyOptional({
    type: String,
    example: 'pecherskyi,podilskyi',
    description:
      'Comma separated district keys of the city. Listings with any district match too',
  })
  @IsOptional()
  @Transform(toList)
  @IsArray()
  @ArrayMaxSize(MAX_DISTRICTS)
  @IsString({ each: true })
  districts?: string[];

  @ApiPropertyOptional({
    enum: Currency,
    description: 'Required with a budget filter',
  })
  @IsOptional()
  @IsEnum(Currency)
  currency?: Currency;

  @ApiPropertyOptional({ minimum: 0, maximum: MAX_BUDGET })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MAX_BUDGET)
  budgetMin?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: MAX_BUDGET })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MAX_BUDGET)
  budgetMax?: number;

  @ApiPropertyOptional({ type: String, example: 'one,two' })
  @IsOptional()
  @Transform(toList)
  @IsArray()
  @IsEnum(RoomOption, { each: true })
  rooms?: RoomOption[];

  @ApiPropertyOptional({ type: String, example: 'asap,within_month' })
  @IsOptional()
  @Transform(toList)
  @IsArray()
  @IsEnum(MoveInPeriod, { each: true })
  moveIn?: MoveInPeriod[];

  @ApiPropertyOptional({ enum: PETS_FILTERS })
  @IsOptional()
  @IsIn(PETS_FILTERS)
  pets?: PetsFilter;

  @ApiPropertyOptional({ type: String, example: 'alone,partner' })
  @IsOptional()
  @Transform(toList)
  @IsArray()
  @IsEnum(LivingWith, { each: true })
  household?: LivingWith[];

  @ApiPropertyOptional({ enum: FEED_SORTS, default: 'newest' })
  @IsOptional()
  @IsIn(FEED_SORTS)
  sort?: FeedSort;

  @ApiPropertyOptional({ minimum: 1, maximum: MAX_FEED_PAGE, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_FEED_PAGE)
  page?: number;
}
