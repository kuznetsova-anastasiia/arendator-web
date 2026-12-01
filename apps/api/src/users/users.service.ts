import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { AppException } from '../common/app.exception.js';
import { ErrorCode } from '../common/error-codes.js';
import { validateBody, validationFailed } from '../common/validation.js';
import { LivingWith, Pets, Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { processAvatar } from '../storage/image.js';
import { StorageService } from '../storage/storage.service.js';
import { parseDateOnly } from './age.js';
import { AgentProfileDto, TenantProfileDto } from './dto/profile.dto.js';
import {
  type MeView,
  type PublicProfileView,
  toMeView,
  toPublicProfileView,
  type UserWithProfiles,
} from './profile.view.js';

const withProfiles = { tenantProfile: true, agentProfile: true } as const;

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async getMe(userId: string): Promise<MeView> {
    return toMeView(await this.findActive(userId));
  }

  async saveProfile(userId: string, body: unknown): Promise<MeView> {
    const user = await this.findActive(userId);

    if (user.role === Role.tenant) {
      await this.saveTenantProfile(
        userId,
        await validateBody(TenantProfileDto, body),
      );
    } else {
      await this.saveAgentProfile(
        userId,
        user.role,
        await validateBody(AgentProfileDto, body),
      );
    }

    return this.getMe(userId);
  }

  async setAvatar(userId: string, file: Buffer | undefined): Promise<MeView> {
    if (!file?.length) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        ErrorCode.InvalidImage,
        'No file uploaded',
      );
    }

    const user = await this.findActive(userId);
    const image = await processAvatar(file);
    const key = `avatars/${randomUUID()}.webp`;

    await this.storage.put(key, image, 'image/webp');
    await this.prisma.user.update({
      where: { id: userId },
      data: { avatarKey: key },
    });
    await this.deleteFile(user.avatarKey);

    return this.getMe(userId);
  }

  async removeAvatar(userId: string): Promise<MeView> {
    const user = await this.findActive(userId);

    if (user.avatarKey) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { avatarKey: null },
      });
      await this.deleteFile(user.avatarKey);
    }

    return this.getMe(userId);
  }

  async getPublicProfile(id: string): Promise<PublicProfileView> {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null, emailVerifiedAt: { not: null } },
      include: withProfiles,
    });
    const view = user ? toPublicProfileView(user) : null;

    if (!view) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ErrorCode.NotFound,
        'Profile not found',
      );
    }

    return view;
  }

  private async saveTenantProfile(
    userId: string,
    dto: TenantProfileDto,
  ): Promise<void> {
    const livesAlone = dto.livingWith === LivingWith.alone;

    if (livesAlone ? dto.peopleCount !== 1 : dto.peopleCount < 2) {
      throw validationFailed([
        { field: 'peopleCount', rules: ['matchesLivingWith'] },
      ]);
    }

    const data = {
      name: dto.name,
      birthDate: parseDateOnly(dto.birthDate),
      livingWith: dto.livingWith,
      peopleCount: dto.peopleCount,
      pets: dto.pets,
      petsComment: dto.pets.includes(Pets.other) ? dto.petsComment : null,
      smoking: dto.smoking,
      occupation: dto.occupation ?? null,
      about: dto.about ?? null,
    };

    await this.prisma.$transaction([
      this.prisma.tenantProfile.upsert({
        where: { userId },
        create: { userId, ...data },
        update: data,
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: { onboardingCompleted: true },
      }),
    ]);
  }

  private async saveAgentProfile(
    userId: string,
    role: Role,
    dto: AgentProfileDto,
  ): Promise<void> {
    const isRealtor = role === Role.realtor;
    const data = {
      name: dto.name,
      phone: dto.phone,
      agency: isRealtor ? (dto.agency ?? null) : null,
      experienceYears: isRealtor ? (dto.experienceYears ?? null) : null,
      about: dto.about ?? null,
    };

    await this.prisma.$transaction([
      this.prisma.agentProfile.upsert({
        where: { userId },
        create: { userId, ...data },
        update: data,
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: { onboardingCompleted: true },
      }),
    ]);
  }

  private async findActive(userId: string): Promise<UserWithProfiles> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: withProfiles,
    });

    if (!user) {
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        ErrorCode.Unauthorized,
        'Unauthorized',
      );
    }

    return user;
  }

  private async deleteFile(key: string | null): Promise<void> {
    if (!key) {
      return;
    }

    try {
      await this.storage.delete(key);
    } catch (error) {
      this.logger.warn(`Failed to delete ${key}`, error as Error);
    }
  }
}
