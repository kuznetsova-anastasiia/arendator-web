import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { Locale, Role } from '../../generated/prisma/enums.js';
import { EmailField, PasswordField, TokenField } from './fields.js';

export class RegisterDto {
  @EmailField()
  email: string;

  @PasswordField()
  password: string;

  @ApiProperty({ enum: Role })
  @IsEnum(Role)
  role: Role;

  @ApiPropertyOptional({ enum: Locale, default: Locale.uk })
  @IsOptional()
  @IsEnum(Locale)
  locale?: Locale;
}

export class LoginDto {
  @EmailField()
  email: string;

  @PasswordField()
  password: string;
}

export class EmailDto {
  @EmailField()
  email: string;
}

export class TokenDto {
  @TokenField()
  token: string;
}

export class ResetPasswordDto {
  @TokenField()
  token: string;

  @PasswordField()
  password: string;
}
