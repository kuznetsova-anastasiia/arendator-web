import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';

import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators/auth.decorators.js';
import { AppException } from '../common/app.exception.js';
import { ErrorCode } from '../common/error-codes.js';
import { FeedQueryDto } from './dto/feed-query.dto.js';
import { ListingDto, ListingStatusDto } from './dto/listing.dto.js';
import {
  FeedPageView,
  ListingDetailsView,
  ListingView,
} from './listing.view.js';
import { ListingsService } from './listings.service.js';

const listingId = new ParseUUIDPipe({
  exceptionFactory: () =>
    new AppException(
      HttpStatus.NOT_FOUND,
      ErrorCode.NotFound,
      'Listing not found',
    ),
});

@ApiTags('listings')
@ApiBearerAuth()
@Controller('listings')
export class ListingsController {
  constructor(private readonly listings: ListingsService) {}

  @Post()
  @Roles('tenant')
  @ApiCreatedResponse({ type: ListingView })
  @ApiBadRequestResponse({ description: 'VALIDATION_FAILED' })
  @ApiForbiddenResponse({ description: 'PROFILE_REQUIRED' })
  @ApiConflictResponse({ description: 'LISTING_LIMIT_REACHED' })
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: ListingDto,
  ): Promise<ListingView> {
    return this.listings.create(user.id, dto);
  }

  @Get()
  @Roles('realtor', 'owner')
  @ApiOkResponse({ type: FeedPageView })
  @ApiBadRequestResponse({ description: 'VALIDATION_FAILED' })
  feed(@Query() query: FeedQueryDto): Promise<FeedPageView> {
    return this.listings.feed(query);
  }

  @Get('my')
  @Roles('tenant')
  @ApiOkResponse({ type: [ListingView] })
  mine(@CurrentUser() user: AuthUser): Promise<ListingView[]> {
    return this.listings.findMine(user.id);
  }

  @Get(':id')
  @ApiOkResponse({ type: ListingDetailsView })
  @ApiNotFoundResponse()
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', listingId) id: string,
  ): Promise<ListingDetailsView> {
    return this.listings.findOne(id, user);
  }

  @Put(':id')
  @Roles('tenant')
  @ApiOkResponse({ type: ListingView })
  @ApiConflictResponse({ description: 'LISTING_NOT_EDITABLE' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', listingId) id: string,
    @Body() dto: ListingDto,
  ): Promise<ListingView> {
    return this.listings.update(id, user.id, dto);
  }

  @Patch(':id/status')
  @Roles('tenant')
  @ApiOkResponse({ type: ListingView })
  @ApiConflictResponse({ description: 'LISTING_INVALID_STATUS' })
  changeStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', listingId) id: string,
    @Body() dto: ListingStatusDto,
  ): Promise<ListingView> {
    return this.listings.changeStatus(id, user.id, dto.status);
  }

  @Post(':id/extend')
  @HttpCode(HttpStatus.OK)
  @Roles('tenant')
  @ApiOkResponse({ type: ListingView })
  @ApiConflictResponse({
    description: 'LISTING_INVALID_STATUS or LISTING_LIMIT_REACHED',
  })
  extend(
    @CurrentUser() user: AuthUser,
    @Param('id', listingId) id: string,
  ): Promise<ListingView> {
    return this.listings.extend(id, user.id);
  }
}
