import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Locale, Role } from '../generated/prisma/enums.js';
import type { User } from '../generated/prisma/client.js';

export function toAvatarUrl(avatarKey: string | null): string | null {
  return avatarKey ? `/api/files/${avatarKey}` : null;
}

export class UserView {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  email: string;

  @ApiProperty({ enum: Role })
  role: Role;

  @ApiProperty({ enum: Locale })
  locale: Locale;

  @ApiProperty()
  emailVerified: boolean;

  @ApiProperty()
  onboardingCompleted: boolean;

  @ApiPropertyOptional({ type: String, nullable: true })
  avatarUrl: string | null;

  @ApiProperty()
  createdAt: Date;
}

export function toUserView(user: User): UserView {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    locale: user.locale,
    emailVerified: user.emailVerifiedAt !== null,
    onboardingCompleted: user.onboardingCompleted,
    avatarUrl: toAvatarUrl(user.avatarKey),
    createdAt: user.createdAt,
  };
}
