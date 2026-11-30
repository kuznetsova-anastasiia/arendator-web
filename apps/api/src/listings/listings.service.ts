import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

import { AppException } from '../common/app.exception.js';
import { ErrorCode } from '../common/error-codes.js';
import { type FieldError, validationFailed } from '../common/validation.js';
import { districtsBelongTo } from '../dictionaries/cities.js';
import type { Listing, Prisma } from '../generated/prisma/client.js';
import { ListingStatus, Pets, Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { parseDateOnly } from '../users/age.js';
import {
  FEED_PAGE_SIZE,
  type FeedQueryDto,
  type FeedSort,
} from './dto/feed-query.dto.js';
import type { ListingDto, SettableStatus } from './dto/listing.dto.js';
import {
  type FeedPageView,
  type ListingDetailsView,
  type ListingView,
  toListingDetailsView,
  toListingView,
  toListingWithTenantView,
} from './listing.view.js';

export const LISTING_TTL_DAYS = 30;
export const MAX_OPEN_LISTINGS = 3;

const OPEN_STATUSES: ListingStatus[] = [
  ListingStatus.active,
  ListingStatus.paused,
];

const TRANSITIONS: Record<ListingStatus, SettableStatus[]> = {
  active: ['paused', 'closed'],
  paused: ['active', 'closed'],
  expired: ['closed'],
  closed: [],
};

const withTenant = {
  tenant: { include: { tenantProfile: true, agentProfile: true } },
} as const;

const FEED_ORDER: Record<FeedSort, Prisma.ListingOrderByWithRelationInput[]> = {
  newest: [{ createdAt: 'desc' }, { id: 'asc' }],
  budget_asc: [{ budgetMin: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }],
  budget_desc: [{ budgetMax: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }],
};

function expiresFrom(now: Date): Date {
  return new Date(now.getTime() + LISTING_TTL_DAYS * 24 * 60 * 60_000);
}

@Injectable()
export class ListingsService {
  private readonly logger = new Logger(ListingsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(tenantId: string, dto: ListingDto): Promise<ListingView> {
    const tenant = await this.prisma.user.findFirst({
      where: { id: tenantId, deletedAt: null },
    });

    if (!tenant?.onboardingCompleted) {
      throw new AppException(
        HttpStatus.FORBIDDEN,
        ErrorCode.ProfileRequired,
        'Fill in the profile before publishing a listing',
      );
    }

    const data = this.toData(dto);
    const now = new Date();

    const listing = await this.prisma.$transaction(async (tx) => {
      await this.lockTenant(tx, tenantId);
      await this.ensureCanOpen(tx, tenantId);

      return tx.listing.create({
        data: { ...data, tenantId, expiresAt: expiresFrom(now) },
      });
    });

    return toListingView(listing);
  }

  async findMine(tenantId: string): Promise<ListingView[]> {
    const listings = await this.prisma.listing.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });

    return listings.map(toListingView);
  }

  async feed(
    query: FeedQueryDto,
    now: Date = new Date(),
  ): Promise<FeedPageView> {
    const where = this.feedWhere(query, now);
    const page = query.page ?? 1;

    const [total, listings] = await this.prisma.$transaction([
      this.prisma.listing.count({ where }),
      this.prisma.listing.findMany({
        where,
        include: withTenant,
        orderBy: FEED_ORDER[query.sort ?? 'newest'],
        skip: (page - 1) * FEED_PAGE_SIZE,
        take: FEED_PAGE_SIZE,
      }),
    ]);

    return {
      items: listings.map(toListingWithTenantView),
      total,
      page,
      pageSize: FEED_PAGE_SIZE,
      pageCount: Math.ceil(total / FEED_PAGE_SIZE),
    };
  }

  async findOne(
    id: string,
    viewer: { id: string; role: Role },
  ): Promise<ListingDetailsView> {
    const listing = await this.prisma.listing.findUnique({
      where: { id },
      include: withTenant,
    });

    if (!listing || listing.tenant.deletedAt) {
      throw this.notFound();
    }

    const isOwner = listing.tenantId === viewer.id;
    const visibleToAgent =
      viewer.role !== Role.tenant &&
      listing.status === ListingStatus.active &&
      listing.expiresAt > new Date();

    if (!isOwner && !visibleToAgent) {
      throw this.notFound();
    }

    return toListingDetailsView(listing, isOwner);
  }

  async update(
    id: string,
    tenantId: string,
    dto: ListingDto,
  ): Promise<ListingView> {
    const listing = await this.findOwned(id, tenantId);

    if (!OPEN_STATUSES.includes(listing.status)) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.ListingNotEditable,
        'Only active or paused listings can be edited',
      );
    }

    const updated = await this.prisma.listing.update({
      where: { id },
      data: this.toData(dto),
    });

    return toListingView(updated);
  }

  async changeStatus(
    id: string,
    tenantId: string,
    status: SettableStatus,
  ): Promise<ListingView> {
    const listing = await this.findOwned(id, tenantId);

    if (!TRANSITIONS[listing.status].includes(status)) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.ListingInvalidStatus,
        `Cannot change status from ${listing.status} to ${status}`,
      );
    }

    const updated = await this.prisma.listing.update({
      where: { id },
      data: {
        status,
        closedAt: status === ListingStatus.closed ? new Date() : null,
      },
    });

    return toListingView(updated);
  }

  async extend(id: string, tenantId: string): Promise<ListingView> {
    const now = new Date();

    const updated = await this.prisma.$transaction(async (tx) => {
      await this.lockTenant(tx, tenantId);
      const listing = await this.findOwned(id, tenantId, tx);

      if (listing.status === ListingStatus.closed) {
        throw new AppException(
          HttpStatus.CONFLICT,
          ErrorCode.ListingInvalidStatus,
          'Closed listings cannot be extended',
        );
      }

      if (listing.status === ListingStatus.expired) {
        await this.ensureCanOpen(tx, tenantId);
      }

      return tx.listing.update({
        where: { id },
        data: {
          expiresAt: expiresFrom(now),
          status:
            listing.status === ListingStatus.expired
              ? ListingStatus.active
              : listing.status,
        },
      });
    });

    return toListingView(updated);
  }

  @Cron(CronExpression.EVERY_HOUR)
  async expireOverdue(now: Date = new Date()): Promise<number> {
    const { count } = await this.prisma.listing.updateMany({
      where: { status: { in: OPEN_STATUSES }, expiresAt: { lte: now } },
      data: { status: ListingStatus.expired },
    });

    if (count > 0) {
      this.logger.log(`Expired ${count} listing(s)`);
    }

    return count;
  }

  private feedWhere(query: FeedQueryDto, now: Date): Prisma.ListingWhereInput {
    const errors: FieldError[] = [];
    const hasBudget =
      query.budgetMin !== undefined || query.budgetMax !== undefined;

    if (
      query.districts?.length &&
      (!query.city || !districtsBelongTo(query.city, query.districts))
    ) {
      errors.push({ field: 'districts', rules: ['belongsToCity'] });
    }

    if (hasBudget && !query.currency) {
      errors.push({ field: 'currency', rules: ['requiredWithBudget'] });
    }

    if (
      query.budgetMin !== undefined &&
      query.budgetMax !== undefined &&
      query.budgetMax < query.budgetMin
    ) {
      errors.push({ field: 'budgetMax', rules: ['notLessThanMin'] });
    }

    if (errors.length > 0) {
      throw validationFailed(errors);
    }

    const profile: Prisma.TenantProfileWhereInput = {};

    if (query.pets) {
      profile.pets = query.pets === 'with' ? { not: Pets.none } : Pets.none;
    }

    if (query.household?.length) {
      profile.livingWith = { in: query.household };
    }

    const conditions: Prisma.ListingWhereInput[] = [];

    if (query.districts?.length) {
      conditions.push({
        OR: [
          { districts: { isEmpty: true } },
          { districts: { hasSome: query.districts } },
        ],
      });
    }

    return {
      status: ListingStatus.active,
      expiresAt: { gt: now },
      tenant: { deletedAt: null, tenantProfile: { is: profile } },
      city: query.city,
      currency: hasBudget ? query.currency : undefined,
      budgetMax:
        query.budgetMin !== undefined ? { gte: query.budgetMin } : undefined,
      budgetMin:
        query.budgetMax !== undefined ? { lte: query.budgetMax } : undefined,
      rooms: query.rooms?.length ? { hasSome: query.rooms } : undefined,
      moveInDate: query.moveInBy
        ? { lte: parseDateOnly(query.moveInBy) }
        : undefined,
      AND: conditions,
    };
  }

  private toData(dto: ListingDto) {
    const errors: FieldError[] = [];

    if (!districtsBelongTo(dto.city, dto.districts)) {
      errors.push({ field: 'districts', rules: ['belongsToCity'] });
    }

    if (dto.budgetMax < dto.budgetMin) {
      errors.push({ field: 'budgetMax', rules: ['notLessThanMin'] });
    }

    if (errors.length > 0) {
      throw validationFailed(errors);
    }

    return {
      city: dto.city,
      districts: dto.districts,
      budgetMin: dto.budgetMin,
      budgetMax: dto.budgetMax,
      currency: dto.currency,
      rooms: dto.rooms,
      moveInDate: parseDateOnly(dto.moveInDate),
      rentTerm: dto.rentTerm,
      wishes: dto.wishes ?? [],
      description: dto.description ?? null,
    };
  }

  private async lockTenant(
    tx: Prisma.TransactionClient,
    tenantId: string,
  ): Promise<void> {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${tenantId}, 0))`;
  }

  private async ensureCanOpen(
    tx: Prisma.TransactionClient,
    tenantId: string,
  ): Promise<void> {
    const open = await tx.listing.count({
      where: { tenantId, status: { in: OPEN_STATUSES } },
    });

    if (open >= MAX_OPEN_LISTINGS) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.ListingLimitReached,
        `No more than ${MAX_OPEN_LISTINGS} open listings`,
        { limit: MAX_OPEN_LISTINGS },
      );
    }
  }

  private async findOwned(
    id: string,
    tenantId: string,
    client: Prisma.TransactionClient = this.prisma,
  ): Promise<Listing> {
    const listing = await client.listing.findUnique({ where: { id } });

    if (!listing || listing.tenantId !== tenantId) {
      throw this.notFound();
    }

    return listing;
  }

  private notFound(): AppException {
    return new AppException(
      HttpStatus.NOT_FOUND,
      ErrorCode.NotFound,
      'Listing not found',
    );
  }
}
