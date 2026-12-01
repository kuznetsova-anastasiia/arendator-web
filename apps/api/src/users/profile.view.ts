import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type {
  AgentProfile,
  TenantProfile,
  User,
} from '../generated/prisma/client.js';
import {
  LivingWith,
  Occupation,
  Pets,
  Role,
  Smoking,
} from '../generated/prisma/enums.js';
import { ageOn, ageRange, formatDateOnly } from './age.js';
import { toAvatarUrl, toUserView, UserView } from './user.view.js';

export class TenantProfileView {
  @ApiProperty()
  name: string;

  @ApiProperty({ format: 'date' })
  birthDate: string;

  @ApiProperty({ enum: LivingWith })
  livingWith: LivingWith;

  @ApiProperty()
  peopleCount: number;

  @ApiProperty({ enum: Pets, isArray: true })
  pets: Pets[];

  @ApiPropertyOptional({ type: String, nullable: true })
  petsComment: string | null;

  @ApiProperty({ enum: Smoking })
  smoking: Smoking;

  @ApiPropertyOptional({ enum: Occupation, nullable: true })
  occupation: Occupation | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  about: string | null;
}

export class AgentProfileView {
  @ApiProperty()
  name: string;

  @ApiProperty()
  phone: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  agency: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  experienceYears: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  about: string | null;
}

export class MeView extends UserView {
  @ApiPropertyOptional({ type: TenantProfileView, nullable: true })
  tenantProfile: TenantProfileView | null;

  @ApiPropertyOptional({ type: AgentProfileView, nullable: true })
  agentProfile: AgentProfileView | null;
}

export class PublicTenantView {
  @ApiPropertyOptional({ type: String, nullable: true, example: '25-29' })
  ageRange: string | null;

  @ApiProperty({ enum: LivingWith })
  livingWith: LivingWith;

  @ApiProperty()
  peopleCount: number;

  @ApiProperty({ enum: Pets, isArray: true })
  pets: Pets[];

  @ApiPropertyOptional({ type: String, nullable: true })
  petsComment: string | null;

  @ApiProperty({ enum: Smoking })
  smoking: Smoking;

  @ApiPropertyOptional({ enum: Occupation, nullable: true })
  occupation: Occupation | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  about: string | null;
}

export class PublicAgentView {
  @ApiPropertyOptional({ type: String, nullable: true })
  agency: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  experienceYears: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  about: string | null;
}

export class PublicProfileView {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: Role })
  role: Role;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  avatarUrl: string | null;

  @ApiProperty()
  memberSince: Date;

  @ApiPropertyOptional({ type: PublicTenantView, nullable: true })
  tenant: PublicTenantView | null;

  @ApiPropertyOptional({ type: PublicAgentView, nullable: true })
  agent: PublicAgentView | null;
}

export type UserWithProfiles = User & {
  tenantProfile: TenantProfile | null;
  agentProfile: AgentProfile | null;
};

function toTenantProfileView(profile: TenantProfile): TenantProfileView {
  return {
    name: profile.name,
    birthDate: formatDateOnly(profile.birthDate),
    livingWith: profile.livingWith,
    peopleCount: profile.peopleCount,
    pets: profile.pets,
    petsComment: profile.petsComment,
    smoking: profile.smoking,
    occupation: profile.occupation,
    about: profile.about,
  };
}

function toAgentProfileView(profile: AgentProfile): AgentProfileView {
  return {
    name: profile.name,
    phone: profile.phone,
    agency: profile.agency,
    experienceYears: profile.experienceYears,
    about: profile.about,
  };
}

export function toMeView(user: UserWithProfiles): MeView {
  return Object.assign(toUserView(user), {
    tenantProfile: user.tenantProfile
      ? toTenantProfileView(user.tenantProfile)
      : null,
    agentProfile: user.agentProfile
      ? toAgentProfileView(user.agentProfile)
      : null,
  });
}

export function toPublicProfileView(
  user: UserWithProfiles,
): PublicProfileView | null {
  const tenant = user.tenantProfile;
  const agent = user.agentProfile;
  const name = tenant?.name ?? agent?.name;

  if (!name) {
    return null;
  }

  return {
    id: user.id,
    role: user.role,
    name,
    avatarUrl: toAvatarUrl(user.avatarKey),
    memberSince: user.createdAt,
    tenant: tenant
      ? {
          ageRange: ageRange(ageOn(tenant.birthDate)),
          livingWith: tenant.livingWith,
          peopleCount: tenant.peopleCount,
          pets: tenant.pets,
          petsComment: tenant.petsComment,
          smoking: tenant.smoking,
          occupation: tenant.occupation,
          about: tenant.about,
        }
      : null,
    agent: agent
      ? {
          agency: agent.agency,
          experienceYears: agent.experienceYears,
          about: agent.about,
        }
      : null,
  };
}
