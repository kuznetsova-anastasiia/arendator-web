CREATE TYPE "ListingStatus" AS ENUM ('active', 'paused', 'expired', 'closed');

CREATE TYPE "Currency" AS ENUM ('UAH', 'USD');

CREATE TYPE "RoomOption" AS ENUM ('studio', 'one', 'two', 'three', 'four_plus');

CREATE TYPE "RentTerm" AS ENUM ('month', 'half_year', 'year');

CREATE TYPE "Wish" AS ENUM ('furniture', 'appliances', 'washing_machine', 'dishwasher', 'balcony', 'parking', 'near_metro', 'pets_allowed');

CREATE TABLE "listings" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "city" TEXT NOT NULL,
    "districts" TEXT[],
    "budget_min" INTEGER NOT NULL,
    "budget_max" INTEGER NOT NULL,
    "currency" "Currency" NOT NULL,
    "rooms" "RoomOption"[],
    "move_in_date" DATE NOT NULL,
    "rent_term" "RentTerm" NOT NULL,
    "wishes" "Wish"[],
    "description" TEXT,
    "status" "ListingStatus" NOT NULL DEFAULT 'active',
    "expires_at" TIMESTAMP(3) NOT NULL,
    "closed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "listings_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "listings_tenant_id_status_idx" ON "listings"("tenant_id", "status");

CREATE INDEX "listings_status_city_expires_at_idx" ON "listings"("status", "city", "expires_at");

ALTER TABLE "listings" ADD CONSTRAINT "listings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
