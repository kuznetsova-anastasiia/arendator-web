import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiExtraModels,
  ApiOkResponse,
  ApiPayloadTooLargeResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/auth.decorators.js';
import { MAX_UPLOAD_BYTES } from '../storage/image.js';
import { AgentProfileDto, TenantProfileDto } from './dto/profile.dto.js';
import { MeView } from './profile.view.js';
import { UsersService } from './users.service.js';

@ApiTags('me')
@ApiBearerAuth()
@ApiUnauthorizedResponse()
@Controller('me')
export class MeController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @ApiOkResponse({ type: MeView })
  me(@CurrentUser() user: AuthUser): Promise<MeView> {
    return this.users.getMe(user.id);
  }

  @Put('profile')
  @ApiExtraModels(TenantProfileDto, AgentProfileDto)
  @ApiBody({
    description:
      'TenantProfileDto for tenants, AgentProfileDto for realtors and owners',
    schema: {
      oneOf: [
        { $ref: getSchemaPath(TenantProfileDto) },
        { $ref: getSchemaPath(AgentProfileDto) },
      ],
    },
  })
  @ApiOkResponse({ type: MeView })
  @ApiBadRequestResponse({ description: 'VALIDATION_FAILED' })
  saveProfile(
    @CurrentUser() user: AuthUser,
    @Body() body: Record<string, unknown>,
  ): Promise<MeView> {
    return this.users.saveProfile(user.id, body);
  }

  @Post('avatar')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiOkResponse({ type: MeView })
  @ApiBadRequestResponse({ description: 'FILE_INVALID_IMAGE' })
  @ApiPayloadTooLargeResponse({ description: 'FILE_TOO_LARGE' })
  uploadAvatar(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<MeView> {
    return this.users.setAvatar(user.id, file?.buffer);
  }

  @Delete('avatar')
  @ApiOkResponse({ type: MeView })
  removeAvatar(@CurrentUser() user: AuthUser): Promise<MeView> {
    return this.users.removeAvatar(user.id);
  }
}
