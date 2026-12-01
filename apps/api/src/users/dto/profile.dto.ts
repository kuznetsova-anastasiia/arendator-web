import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  registerDecorator,
  ValidateIf,
  type ValidationOptions,
} from 'class-validator';

import {
  LivingWith,
  Occupation,
  Pets,
  Smoking,
} from '../../generated/prisma/enums.js';
import {
  ageOn,
  formatDateOnly,
  MAX_AGE,
  MIN_AGE,
  parseDateOnly,
} from '../age.js';

export const NAME_MAX_LENGTH = 60;
export const ABOUT_MAX_LENGTH = 500;
export const PETS_COMMENT_MAX_LENGTH = 100;
export const AGENCY_MAX_LENGTH = 100;
export const MAX_PEOPLE = 10;
export const MAX_EXPERIENCE_YEARS = 60;

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const emptyToUndefined = ({ value }: { value: unknown }) => {
  const trimmed = typeof value === 'string' ? value.trim() : value;
  return trimmed === '' || trimmed === null ? undefined : trimmed;
};

const normalizePhone = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.replace(/[\s()-]/g, '') : value;

function IsAdultBirthDate(options?: ValidationOptions): PropertyDecorator {
  return (target, propertyName) => {
    registerDecorator({
      name: 'isAdultBirthDate',
      target: target.constructor,
      propertyName: propertyName as string,
      options,
      validator: {
        validate(value: unknown) {
          if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return false;
          }

          const date = parseDateOnly(value);

          if (Number.isNaN(date.getTime()) || formatDateOnly(date) !== value) {
            return false;
          }

          const age = ageOn(date);
          return age >= MIN_AGE && age <= MAX_AGE;
        },
      },
    });
  };
}

export class TenantProfileDto {
  @ApiProperty({ maxLength: NAME_MAX_LENGTH, example: 'Олена' })
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(NAME_MAX_LENGTH)
  name: string;

  @ApiProperty({ format: 'date', example: '1998-04-21' })
  @IsAdultBirthDate()
  birthDate: string;

  @ApiProperty({ enum: LivingWith })
  @IsEnum(LivingWith)
  livingWith: LivingWith;

  @ApiProperty({ minimum: 1, maximum: MAX_PEOPLE })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PEOPLE)
  peopleCount: number;

  @ApiProperty({
    enum: Pets,
    isArray: true,
    description: 'Empty means no pets',
  })
  @IsArray()
  @ArrayUnique()
  @IsEnum(Pets, { each: true })
  pets: Pets[];

  @ApiPropertyOptional({ maxLength: PETS_COMMENT_MAX_LENGTH })
  @Transform(emptyToUndefined)
  @ValidateIf(
    (dto: TenantProfileDto) =>
      Array.isArray(dto.pets) && dto.pets.includes(Pets.other),
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(PETS_COMMENT_MAX_LENGTH)
  petsComment?: string;

  @ApiProperty({ enum: Smoking })
  @IsEnum(Smoking)
  smoking: Smoking;

  @ApiPropertyOptional({ enum: Occupation })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsEnum(Occupation)
  occupation?: Occupation;

  @ApiPropertyOptional({ maxLength: ABOUT_MAX_LENGTH })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(ABOUT_MAX_LENGTH)
  about?: string;
}

export class AgentProfileDto {
  @ApiProperty({ maxLength: NAME_MAX_LENGTH, example: 'Петро' })
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(NAME_MAX_LENGTH)
  name: string;

  @ApiProperty({ example: '+380671234567' })
  @Transform(normalizePhone)
  @IsString()
  @Matches(/^\+?\d{10,15}$/)
  phone: string;

  @ApiPropertyOptional({
    maxLength: AGENCY_MAX_LENGTH,
    description: 'Realtors only',
  })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(AGENCY_MAX_LENGTH)
  agency?: string;

  @ApiPropertyOptional({
    minimum: 0,
    maximum: MAX_EXPERIENCE_YEARS,
    description: 'Realtors only',
  })
  @Transform(emptyToUndefined)
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MAX_EXPERIENCE_YEARS)
  experienceYears?: number;

  @ApiPropertyOptional({ maxLength: ABOUT_MAX_LENGTH })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(ABOUT_MAX_LENGTH)
  about?: string;
}
