import {
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';

import { AppException } from '../common/app.exception.js';
import { ErrorCode } from '../common/error-codes.js';
import { PublicProfileView } from './profile.view.js';
import { UsersService } from './users.service.js';

const notFound = () =>
  new AppException(
    HttpStatus.NOT_FOUND,
    ErrorCode.NotFound,
    'Profile not found',
  );

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get(':id')
  @ApiOkResponse({ type: PublicProfileView })
  @ApiNotFoundResponse()
  profile(
    @Param('id', new ParseUUIDPipe({ exceptionFactory: notFound })) id: string,
  ): Promise<PublicProfileView> {
    return this.users.getPublicProfile(id);
  }
}
