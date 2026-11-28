import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';

import type { Env } from '../config/env.js';
import { AuthService, type Session } from './auth.service.js';
import { Public } from './decorators/auth.decorators.js';
import {
  EmailDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  TokenDto,
} from './dto/auth.dto.js';
import { SessionView, toSessionView } from './session.view.js';

export const REFRESH_COOKIE = 'refresh_token';
const REFRESH_COOKIE_PATH = '/api/auth';
const minute = 60_000;

@ApiTags('auth')
@Public()
@Controller('auth')
export class AuthController {
  private readonly cookieSecure: boolean;

  constructor(
    private readonly auth: AuthService,
    config: ConfigService<Env, true>,
  ) {
    this.cookieSecure = config.get('COOKIE_SECURE', { infer: true });
  }

  @Post('register')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 5, ttl: minute } })
  @ApiNoContentResponse({
    description: 'Account created, verification email sent',
  })
  @ApiConflictResponse({ description: 'AUTH_EMAIL_TAKEN' })
  @ApiBadRequestResponse({ description: 'VALIDATION_FAILED' })
  async register(@Body() dto: RegisterDto): Promise<void> {
    await this.auth.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: minute } })
  @ApiOkResponse({ type: SessionView })
  @ApiUnauthorizedResponse({ description: 'AUTH_INVALID_CREDENTIALS' })
  @ApiForbiddenResponse({ description: 'AUTH_EMAIL_NOT_VERIFIED' })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionView> {
    const session = await this.auth.login(dto, request.headers['user-agent']);
    return this.respondWithSession(response, session);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: minute } })
  @ApiCookieAuth(REFRESH_COOKIE)
  @ApiOkResponse({ type: SessionView })
  @ApiUnauthorizedResponse({ description: 'AUTH_INVALID_TOKEN' })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionView> {
    try {
      const session = await this.auth.refresh(
        this.readRefreshCookie(request),
        request.headers['user-agent'],
      );
      return this.respondWithSession(response, session);
    } catch (error) {
      this.clearRefreshCookie(response);
      throw error;
    }
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiCookieAuth(REFRESH_COOKIE)
  @ApiNoContentResponse()
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.auth.logout(this.readRefreshCookie(request));
    this.clearRefreshCookie(response);
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: minute } })
  @ApiOkResponse({ type: SessionView })
  @ApiBadRequestResponse({ description: 'AUTH_INVALID_TOKEN' })
  async verifyEmail(
    @Body() dto: TokenDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionView> {
    const session = await this.auth.verifyEmail(
      dto.token,
      request.headers['user-agent'],
    );
    return this.respondWithSession(response, session);
  }

  @Post('resend-verification')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 3, ttl: minute } })
  @ApiNoContentResponse({
    description: 'Always succeeds to avoid revealing registered emails',
  })
  async resendVerification(@Body() dto: EmailDto): Promise<void> {
    await this.auth.resendVerification(dto.email);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 3, ttl: minute } })
  @ApiNoContentResponse({
    description: 'Always succeeds to avoid revealing registered emails',
  })
  async forgotPassword(@Body() dto: EmailDto): Promise<void> {
    await this.auth.forgotPassword(dto.email);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 10, ttl: minute } })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ description: 'AUTH_INVALID_TOKEN' })
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<void> {
    await this.auth.resetPassword(dto);
  }

  private respondWithSession(
    response: Response,
    session: Session,
  ): SessionView {
    response.cookie(REFRESH_COOKIE, session.refreshToken, {
      ...this.cookieOptions(),
      expires: session.refreshExpiresAt,
    });
    return toSessionView(session);
  }

  private clearRefreshCookie(response: Response): void {
    response.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.cookieSecure,
      sameSite: 'lax',
      path: REFRESH_COOKIE_PATH,
    };
  }

  private readRefreshCookie(request: Request): string | undefined {
    const cookies = request.cookies as
      Record<string, string | undefined> | undefined;
    return cookies?.[REFRESH_COOKIE];
  }
}
