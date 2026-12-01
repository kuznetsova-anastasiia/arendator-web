# Tenant requests (listings)

A listing is a tenant's request: where, for how much and what kind of apartment they want. Realtors and owners will browse listings in the feed (stage 4) and respond to them (stage 5).

## Fields

| Field | Values | Notes |
|---|---|---|
| `city` | `kyiv`, `lviv`, `odesa` | From the cities dictionary |
| `districts` | district keys of the city, up to 10 | Empty means any district |
| `budgetMin`, `budgetMax` | 0–1,000,000, integer | `budgetMax` must not be less than `budgetMin` |
| `currency` | `UAH`, `USD` | |
| `rooms` | `studio`, `one`, `two`, `three`, `four_plus`, at least one | |
| `moveIn` | `asap`, `within_month`, `in_1_3_months`, `flexible` | When the home is needed. A period instead of an exact date: tenants rarely know the day, and a date was read both as "from" and as "until" |
| `rentTerm` | `month`, `half_year`, `year` | Minimum rental term |
| `wishes` | `furniture`, `appliances`, `washing_machine`, `dishwasher`, `balcony`, `parking`, `near_metro`, `pets_allowed` | Optional |
| `description` | up to 1000 characters | Optional |

Household, pets and smoking are not part of the listing. They come from the tenant profile and are shown next to the listing.

## Cities dictionary

`apps/api/src/dictionaries/cities.ts` holds cities and districts with keys in Latin script and names in Ukrainian and English. Listings store keys, so renaming a district does not touch existing data, and the feed in stage 4 can filter by exact values. The frontend loads the dictionary once from `GET /api/dictionaries/cities` (cached for an hour).

The dictionary lives in code rather than in a database table because it changes rarely and such changes should go through code review.

## Statuses

```
            pause                     close
  active ◄────────► paused ──────────────────► closed
     │      resume     │                          ▲
     │ 30 days pass    │ 30 days pass             │ close
     ▼                 ▼                          │
  expired ◄────────────┴──────────────────────────┘
     │
     └── extend ──► active (if a slot is free)
```

| From | Allowed |
|---|---|
| `active` | pause, close, extend |
| `paused` | resume, close, extend |
| `expired` | close, extend (becomes `active`) |
| `closed` | nothing, final |

`expired` is set by the system only. The client cannot send it.

## Rules

- **Profile required.** Only tenants with a filled in profile can publish (`403 PROFILE_REQUIRED`).
- **Limit.** A tenant can have up to 3 open (active or paused) listings (`409 LISTING_LIMIT_REACHED`). Paused listings count, otherwise a tenant could keep many listings paused and switch them on in turns.
- **Lifetime.** A listing is active for 30 days. Extending sets the expiry to 30 days from now. Extending an expired listing also checks the limit.
- **Editing.** Only open listings can be edited (`409 LISTING_NOT_EDITABLE`).
- **Visibility.** The author sees their listing in any status. Realtors and owners see only active, not expired listings. Other tenants never see it. In every other case the API answers 404, so it does not reveal that the listing exists.

## Concurrency

The limit check and the insert run in one transaction with a PostgreSQL advisory lock on the tenant id:

```sql
SELECT pg_advisory_xact_lock(hashtextextended(:tenantId, 0))
```

Without the lock, two requests sent at the same moment could both count 2 open listings and both create a third one. The lock makes requests of the same tenant wait for each other and does not slow down other tenants. It is released automatically at the end of the transaction. An e2e test sends 6 parallel requests and expects exactly 3 listings.

## Expiry job

`ListingsService.expireOverdue()` runs every hour (`@nestjs/schedule`) and moves active and paused listings with `expiresAt <= now` to `expired`. Queries that show listings to agents also check `expiresAt`, so a listing disappears from the feed on time even between job runs.

## Endpoints

| Method | Path | Who | Result |
|---|---|---|---|
| POST | `/api/listings` | tenant | 201 listing |
| GET | `/api/listings/my` | tenant | own listings, newest first |
| GET | `/api/listings/:id` | author, or agent for active listings | listing with the tenant's public profile |
| PUT | `/api/listings/:id` | author | edited listing |
| PATCH | `/api/listings/:id/status` | author | `{ "status": "active" \| "paused" \| "closed" }` |
| POST | `/api/listings/:id/extend` | author | listing with a new expiry |
| GET | `/api/dictionaries/cities` | anyone | cities and districts |

## Frontend

| Piece | Responsibility |
|---|---|
| `stores/listings.ts` | Own listings, open and archived lists, `canCreate` |
| `stores/dictionaries.ts` | Cities dictionary, loaded once, localized names |
| `validation/listing.ts` | Form schema, payload builder, initial values |
| `composables/useListingFormat.ts` | Budget, place, rooms and dates as text in the current language |
| `utils/format.ts` | Money formatting with `Intl.NumberFormat` |
| `components/ui/MultiChipSelect.vue`, `BudgetRange.vue` | Multiple choice chips; budget range with currency |
| `components/listings/` | Listing card, status badge, listing form |
| `views/app/MyRequestsView.vue` | `/my-requests`: open and archived requests with actions |
| `views/listings/ListingFormView.vue` | `/my-requests/new`, `/my-requests/:id/edit` |
| `views/listings/ListingDetailView.vue` | `/listings/:id`: the request as realtors see it |
