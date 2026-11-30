import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { Listing } from '../generated/prisma/client.js';
import {
  Currency,
  ListingStatus,
  RentTerm,
  RoomOption,
  Wish,
} from '../generated/prisma/enums.js';
import { formatDateOnly } from '../users/age.js';
import {
  PublicProfileView,
  toPublicProfileView,
  type UserWithProfiles,
} from '../users/profile.view.js';

export class ListingView {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  city: string;

  @ApiProperty({ type: [String] })
  districts: string[];

  @ApiProperty()
  budgetMin: number;

  @ApiProperty()
  budgetMax: number;

  @ApiProperty({ enum: Currency })
  currency: Currency;

  @ApiProperty({ enum: RoomOption, isArray: true })
  rooms: RoomOption[];

  @ApiProperty({ format: 'date' })
  moveInDate: string;

  @ApiProperty({ enum: RentTerm })
  rentTerm: RentTerm;

  @ApiProperty({ enum: Wish, isArray: true })
  wishes: Wish[];

  @ApiPropertyOptional({ type: String, nullable: true })
  description: string | null;

  @ApiProperty({ enum: ListingStatus })
  status: ListingStatus;

  @ApiProperty()
  expiresAt: Date;

  @ApiProperty()
  createdAt: Date;
}

export class ListingWithTenantView extends ListingView {
  @ApiPropertyOptional({ type: PublicProfileView, nullable: true })
  tenant: PublicProfileView | null;
}

export class ListingDetailsView extends ListingWithTenantView {
  @ApiProperty({ description: 'The current user is the author' })
  isOwner: boolean;
}

export class FeedPageView {
  @ApiProperty({ type: [ListingWithTenantView] })
  items: ListingWithTenantView[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  pageSize: number;

  @ApiProperty()
  pageCount: number;
}

export function toListingView(listing: Listing): ListingView {
  return {
    id: listing.id,
    city: listing.city,
    districts: listing.districts,
    budgetMin: listing.budgetMin,
    budgetMax: listing.budgetMax,
    currency: listing.currency,
    rooms: listing.rooms,
    moveInDate: formatDateOnly(listing.moveInDate),
    rentTerm: listing.rentTerm,
    wishes: listing.wishes,
    description: listing.description,
    status: listing.status,
    expiresAt: listing.expiresAt,
    createdAt: listing.createdAt,
  };
}

export function toListingWithTenantView(
  listing: Listing & { tenant: UserWithProfiles },
): ListingWithTenantView {
  return Object.assign(toListingView(listing), {
    tenant: toPublicProfileView(listing.tenant),
  });
}

export function toListingDetailsView(
  listing: Listing & { tenant: UserWithProfiles },
  isOwner: boolean,
): ListingDetailsView {
  return Object.assign(toListingWithTenantView(listing), { isOwner });
}
