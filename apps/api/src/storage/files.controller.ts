import { Controller, Get, HttpStatus, Param, Res } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { Public } from '../auth/decorators/auth.decorators.js';
import { AppException } from '../common/app.exception.js';
import { ErrorCode } from '../common/error-codes.js';
import { StorageService } from './storage.service.js';

const AVATAR_FILE = /^[0-9a-f-]{36}\.webp$/;

@ApiTags('files')
@Public()
@Controller('files')
export class FilesController {
  constructor(private readonly storage: StorageService) {}

  @Get('avatars/:file')
  @ApiOkResponse({ description: 'Avatar image (WebP)' })
  @ApiNotFoundResponse()
  async avatar(
    @Param('file') file: string,
    @Res() response: Response,
  ): Promise<void> {
    if (!AVATAR_FILE.test(file)) {
      throw this.notFound();
    }

    const stored = await this.storage.get(`avatars/${file}`);

    if (!stored) {
      throw this.notFound();
    }

    response.setHeader('Content-Type', stored.contentType);
    response.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    response.setHeader('X-Content-Type-Options', 'nosniff');

    if (stored.contentLength !== undefined) {
      response.setHeader('Content-Length', stored.contentLength);
    }

    stored.body.pipe(response);
  }

  private notFound(): AppException {
    return new AppException(
      HttpStatus.NOT_FOUND,
      ErrorCode.NotFound,
      'File not found',
    );
  }
}
