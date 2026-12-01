import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { CITIES } from '../../dictionaries/cities.js';
import {
  Currency,
  MoveInPeriod,
  RentTerm,
  RoomOption,
  Wish,
} from '../../generated/prisma/enums.js';

export const MAX_BUDGET = 1_000_000;
export const MAX_DISTRICTS = 10;
export const DESCRIPTION_MAX_LENGTH = 1000;

const emptyToUndefined = ({ value }: { value: unknown }) => {
  const trimmed = typeof value === 'string' ? value.trim() : value;
  return trimmed === '' || trimmed === null ? undefined : trimmed;
};

export class ListingDto {
  @ApiProperty({ enum: CITIES.map((city) => city.key), example: 'kyiv' })
  @IsIn(CITIES.map((city) => city.key))
  city: string;

  @ApiProperty({
    type: [String],
    example: ['pecherskyi', 'podilskyi'],
    description: 'District keys of the city. Empty means any district',
  })
  @IsArray()
  @ArrayMaxSize(MAX_DISTRICTS)
  @ArrayUnique()
  @IsString({ each: true })
  districts: string[];

  @ApiProperty({ minimum: 0, maximum: MAX_BUDGET, example: 15000 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MAX_BUDGET)
  budgetMin: number;

  @ApiProperty({ minimum: 1, maximum: MAX_BUDGET, example: 22000 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_BUDGET)
  budgetMax: number;

  @ApiProperty({ enum: Currency })
  @IsEnum(Currency)
  currency: Currency;

  @ApiProperty({ enum: RoomOption, isArray: true })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsEnum(RoomOption, { each: true })
  rooms: RoomOption[];

  @ApiProperty({
    enum: MoveInPeriod,
    description: 'When the tenant needs the apartment',
  })
  @IsEnum(MoveInPeriod)
  moveIn: MoveInPeriod;

  @ApiProperty({ enum: RentTerm })
  @IsEnum(RentTerm)
  rentTerm: RentTerm;

  @ApiPropertyOptional({ enum: Wish, isArray: true, default: [] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsEnum(Wish, { each: true })
  wishes?: Wish[];

  @ApiPropertyOptional({ maxLength: DESCRIPTION_MAX_LENGTH })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(DESCRIPTION_MAX_LENGTH)
  description?: string;
}

export const SETTABLE_STATUSES = ['active', 'paused', 'closed'] as const;
export type SettableStatus = (typeof SETTABLE_STATUSES)[number];

export class ListingStatusDto {
  @ApiProperty({ enum: SETTABLE_STATUSES })
  @IsIn(SETTABLE_STATUSES)
  status: SettableStatus;
}
