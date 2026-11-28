import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';

import { AppException } from '../common/app.exception.js';
import { ErrorCode } from '../common/error-codes.js';
import type { Env } from '../config/env.js';
import { Prisma, type User } from '../generated/prisma/client.js';
import { EmailTokenType, Locale } from '../generated/prisma/enums.js';
import { MailService } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { toUserView, type UserView } from '../users/user.view.js';
import type { AccessTokenPayload } from './auth.types.js';
import type {
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto/auth.dto.js';
import { addDays, addMinutes, generateToken, hashToken } from './tokens.js';

export const VERIFY_EMAIL_TTL_MINUTES = 24 * 60;
export const RESET_PASSWORD_TTL_MINUTES = 60;
export const REFRESH_REUSE_GRACE_MS = 10_000;

export interface Session {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresAt: Date;
  user: UserView;
}

@Injectable()
export class AuthService {
  private readonly accessTtlSeconds: number;
  private readonly refreshTtlDays: number;
  private dummyHash?: Promise<string>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
    config: ConfigService<Env, true>,
  ) {
    this.accessTtlSeconds = config.get('JWT_ACCESS_TTL_SECONDS', {
      infer: true,
    });
    this.refreshTtlDays = config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true });
  }

  async register(dto: RegisterDto): Promise<void> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existing) {
      throw this.emailTaken();
    }

    try {
      const user = await this.prisma.user.create({
        data: {
          email: dto.email,
          passwordHash: await this.hashPassword(dto.password),
          role: dto.role,
          locale: dto.locale ?? Locale.uk,
        },
      });
      await this.sendVerification(user);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw this.emailTaken();
      }
      throw error;
    }
  }

  async login(dto: LoginDto, userAgent?: string): Promise<Session> {
    const user = await this.prisma.user.findFirst({
      where: { email: dto.email, deletedAt: null },
    });
    const hash = user?.passwordHash ?? (await this.getDummyHash());
    const passwordValid = await argon2.verify(hash, dto.password);

    if (!user || !passwordValid) {
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        ErrorCode.InvalidCredentials,
        'Invalid email or password',
      );
    }

    if (!user.emailVerifiedAt) {
      throw new AppException(
        HttpStatus.FORBIDDEN,
        ErrorCode.EmailNotVerified,
        'Email is not verified',
      );
    }

    return this.createSession(user, userAgent);
  }

  async refresh(
    rawToken: string | undefined,
    userAgent?: string,
  ): Promise<Session> {
    if (!rawToken) {
      throw this.invalidToken(HttpStatus.UNAUTHORIZED);
    }

    const now = new Date();
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(rawToken) },
      include: { user: true },
    });

    if (!stored) {
      throw this.invalidToken(HttpStatus.UNAUTHORIZED);
    }

    if (stored.revokedAt) {
      const revokedRecently =
        now.getTime() - stored.revokedAt.getTime() < REFRESH_REUSE_GRACE_MS;

      if (!revokedRecently) {
        await this.revokeAllSessions(stored.userId);
      }

      throw this.invalidToken(HttpStatus.UNAUTHORIZED);
    }

    if (stored.expiresAt <= now || stored.user.deletedAt) {
      throw this.invalidToken(HttpStatus.UNAUTHORIZED);
    }

    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: now },
    });

    if (count === 0) {
      throw this.invalidToken(HttpStatus.UNAUTHORIZED);
    }

    return this.createSession(stored.user, userAgent);
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) {
      return;
    }

    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async verifyEmail(token: string, userAgent?: string): Promise<Session> {
    const record = await this.consumeEmailToken(
      token,
      EmailTokenType.verify_email,
    );
    const user = await this.prisma.user.update({
      where: { id: record.userId },
      data: { emailVerifiedAt: record.user.emailVerifiedAt ?? new Date() },
    });

    return this.createSession(user, userAgent);
  }

  async resendVerification(email: string): Promise<void> {
    const user = await this.prisma.user.findFirst({
      where: { email, deletedAt: null },
    });

    if (user && !user.emailVerifiedAt) {
      await this.sendVerification(user);
    }
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.prisma.user.findFirst({
      where: { email, deletedAt: null },
    });

    if (!user) {
      return;
    }

    const token = await this.issueEmailToken(
      user.id,
      EmailTokenType.reset_password,
      RESET_PASSWORD_TTL_MINUTES,
    );
    await this.mail.sendResetPassword(user.email, user.locale, token);
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const record = await this.consumeEmailToken(
      dto.token,
      EmailTokenType.reset_password,
    );
    const passwordHash = await this.hashPassword(dto.password);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: {
          passwordHash,
          emailVerifiedAt: record.user.emailVerifiedAt ?? new Date(),
        },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
  }

  private async createSession(
    user: User,
    userAgent?: string,
  ): Promise<Session> {
    const payload: AccessTokenPayload = { sub: user.id, role: user.role };
    const accessToken = await this.jwt.signAsync(payload);
    const refreshToken = generateToken();
    const refreshExpiresAt = addDays(new Date(), this.refreshTtlDays);

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: refreshExpiresAt,
        userAgent: userAgent?.slice(0, 255),
      },
    });

    return {
      accessToken,
      expiresIn: this.accessTtlSeconds,
      refreshToken,
      refreshExpiresAt,
      user: toUserView(user),
    };
  }

  private async sendVerification(user: User): Promise<void> {
    const token = await this.issueEmailToken(
      user.id,
      EmailTokenType.verify_email,
      VERIFY_EMAIL_TTL_MINUTES,
    );
    await this.mail.sendVerifyEmail(user.email, user.locale, token);
  }

  private async issueEmailToken(
    userId: string,
    type: EmailTokenType,
    ttlMinutes: number,
  ): Promise<string> {
    const token = generateToken();
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.emailToken.updateMany({
        where: { userId, type, usedAt: null },
        data: { usedAt: now },
      }),
      this.prisma.emailToken.create({
        data: {
          userId,
          type,
          tokenHash: hashToken(token),
          expiresAt: addMinutes(now, ttlMinutes),
        },
      }),
    ]);

    return token;
  }

  private async consumeEmailToken(token: string, type: EmailTokenType) {
    const now = new Date();
    const record = await this.prisma.emailToken.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: true },
    });

    if (
      !record ||
      record.type !== type ||
      record.usedAt ||
      record.expiresAt <= now ||
      record.user.deletedAt
    ) {
      throw this.invalidToken(HttpStatus.BAD_REQUEST);
    }

    const { count } = await this.prisma.emailToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: now },
    });

    if (count === 0) {
      throw this.invalidToken(HttpStatus.BAD_REQUEST);
    }

    return record;
  }

  private async revokeAllSessions(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private hashPassword(password: string): Promise<string> {
    return argon2.hash(password, { type: argon2.argon2id });
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= this.hashPassword(generateToken());
    return this.dummyHash;
  }

  private emailTaken(): AppException {
    return new AppException(
      HttpStatus.CONFLICT,
      ErrorCode.EmailTaken,
      'Email is already registered',
    );
  }

  private invalidToken(status: HttpStatus): AppException {
    return new AppException(
      status,
      ErrorCode.InvalidToken,
      'Token is invalid or expired',
    );
  }
}
