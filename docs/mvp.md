# Arendator — MVP

## 1. Product idea

Arendator is a rental search service with "reverse" listings. Listings are posted by tenants rather than realtors: a tenant describes the apartment they are looking for, sets a budget and tells a bit about themselves. Realtors and property owners browse these listings and respond with matching options and their terms of cooperation.

**Problem.** Tenants spend hours scrolling through hundreds of similar listings, many of them outdated or fake. Realtors and owners know nothing about a potential tenant until they start a conversation.

**Solution.** A tenant describes their request once and offers come to them. A realtor or owner immediately sees who is looking: household, pets, budget, timing.

**MVP goal.** Validate the core flow: "a tenant creates a request → receives responses → picks an interesting one → reaches an agreement in chat".

## 2. Roles

| Role | Who | Permissions |
|---|---|---|
| **Tenant** (`tenant`) | Looking for an apartment | Create and edit own listings, view responses to them, accept and decline responses, chat with authors of accepted responses |
| **Realtor** (`realtor`) | Agent or agency | Browse and filter the listing feed, respond with an offer and terms (commission), chat after a response is accepted, add listings to favorites |
| **Owner** (`owner`) | Rents out their own apartment | Same as realtor, without commission. Marked as owner in the profile |

Rules:
- one role per account, chosen at sign-up and not changeable in the MVP;
- realtors and owners cannot create listings;
- tenants cannot see other tenants' listings in the feed.

## 3. User flows

### Tenant
1. Signs up and picks the "Tenant" role.
2. Confirms the email address.
3. Completes the profile questionnaire (onboarding).
4. Creates a listing: city, districts, budget, rooms, move-in date, wishes.
5. Gets notified about a new response.
6. Compares responses, marks interesting ones or declines them.
7. A chat opens with the authors of accepted responses, and contacts become visible.
8. Finds an apartment and closes the listing.

### Realtor / owner
1. Signs up, picks a role and fills in a short questionnaire.
2. Opens the feed and filters by city, budget, rooms and date.
3. Opens a listing and reads the tenant's profile.
4. Sends a response: apartment details, photos, price, terms.
5. Tracks the response status in "My responses".
6. If the response is accepted, chats with the tenant.

## 4. Functional requirements

### 4.1. Authentication
- Sign-up with email, password and role.
- Email confirmation via a link.
- Sign-in and sign-out. Sign-in is allowed only after the email is confirmed.
- Password reset via an emailed link.
- JWT: short-lived access token and refresh token in an httpOnly cookie.
- Route protection on the frontend (router guards) and on the backend (role guards).
- Password of at least 8 characters, stored as a hash (bcrypt or argon2).

### 4.2. Onboarding (questionnaire)
A multi-step form shown after the email is confirmed. It can be skipped; the cabinet then shows a reminder. Until it is completed, a tenant cannot publish a listing and a realtor or owner cannot respond.

**Tenant:**
| Field | Type | Required |
|---|---|---|
| Name | text | yes |
| Date of birth (shown on the site as an age range) | date | yes |
| Living with | alone / partner / with children / with friends | yes |
| Number of people | number | yes |
| Pets | none, or one or more of cat / dog / other + comment | yes |
| Smoking | non-smoker / smokes on the balcony / smoker | yes |
| Occupation | employed / student / freelance / other | no |
| About | text up to 500 characters | no |
| Photo | image | no |

**Realtor:** name, phone, agency (optional), years of experience, about.
**Owner:** name, phone, about.

Users can go back to the previous step and the draft is saved. All data can be edited later in the profile.

### 4.3. Tenant listings
Fields:
- city (one) and districts (several, none means any district). Cities in the MVP: Kyiv, Lviv, Odesa with their administrative districts;
- budget range and currency (UAH or USD);
- rooms: studio / 1 / 2 / 3 / 4+ (multiple choice);
- when the home is needed: as soon as possible / within a month / in 1–3 months / flexible;
- rental term: from 1 month / from 6 months / from 1 year;
- wish chips: furniture, appliances, washing machine, dishwasher, balcony, parking, near metro, pets allowed;
- description: free text up to 1000 characters.

Household, pets and smoking data come from the profile and are shown on the listing card automatically.

Statuses: `active`, `paused`, `expired`, `closed`. A listing expires automatically after 30 days; extending takes one click and also brings an expired listing back. Closing is final.

Only tenants with a filled in profile can publish.

Limits: no more than 3 open (active or paused) listings per tenant.

### 4.4. Feed and filters
Available to realtors and owners only.

Filters:
- city, districts;
- budget: shows listings whose range overlaps the selected one;
- rooms;
- move-in date "by";
- with pets / without pets;
- household: alone / couple / family.

Sorting: newest first, budget ascending or descending.

Filters are stored in URL query parameters so the page can be shared via a link and survives a reload. Pagination of 20 cards per page. Cards show a "You have already responded" badge (added with responses in stage 5). Details: [feed.md](feed.md).

### 4.5. Responses
A response is a structured offer, not a plain message.

Fields:
- address or district;
- monthly price;
- rooms, area, floor;
- available from;
- photos: 1 to 5;
- terms: commission (realtors only), deposit, minimum term, pets allowed;
- comment up to 500 characters.

Statuses:
`sent` → `viewed` (the tenant opened it) → `accepted` / `declined`. The author can withdraw a response until it is accepted (`withdrawn`).

Rules:
- one response per listing per user;
- no responses to closed or paused listings;
- tenants see responses to a listing as cards and can compare them;
- on `accepted`, a conversation is created and both sides' contacts become visible.

### 4.6. Messages
- A conversation appears only after the tenant accepts a response.
- Conversation list with the last message and an unread counter.
- The response card is pinned at the top of the conversation.
- Text only, up to 2000 characters.
- New messages are fetched by polling every 5–10 seconds. WebSocket is the next stage.
- Read receipts.

### 4.7. Profile
- **Own profile:** view and edit questionnaire data and photo.
- **Other user's profile:** public part only. Age is shown as a range (18–24, 25–29, 30–34, 35–39, 40–49, 50–59, 60+), contacts are hidden until a response is accepted.
- **Photo:** processed on the server into a 512×512 WebP image. EXIF metadata, including GPS coordinates, is removed.
- Realtors get a "Realtor" badge, owners get an "Owner" badge.

### 4.8. Settings
- Change email (with confirmation) and password.
- Privacy: whether to show photo and age.
- Notifications: email on new responses, messages and response status changes (on/off).
- Account deletion: soft delete with data anonymization.

### 4.9. Notifications
- In-app: bell icon with a counter and an event list (new response, response status change, new message).
- Email: the same events, if enabled in settings.

### 4.10. Favorites
Realtors and owners can save listings to favorites and view the saved list.

### 4.11. Reports
A "Report" button on listings, responses and profiles. A report is stored in the database with a reason; in the MVP reports are reviewed manually, without an admin panel.

### 4.12. Localization
- Interface languages: Ukrainian (default) and English, with a switcher in the header.
- The language is detected from the saved choice, then from the browser languages.
- The language chosen at sign-up is stored on the user and used for emails.
- The API returns error codes, and the frontend translates them.

## 5. Data model

```
User
  id, email, passwordHash, role (tenant | realtor | owner), locale (uk | en),
  emailVerifiedAt, onboardingCompleted, avatarKey, createdAt, deletedAt

TenantProfile
  userId, name, birthDate, livingWith, peopleCount,
  pets[], petsComment, smoking, occupation, about

AgentProfile
  userId, name, phone, agency, experienceYears, about

UserSettings
  userId, showAvatar, showAge,
  notifyResponsesEmail, notifyMessagesEmail, notifyStatusEmail

Listing
  id, tenantId, city, districts[], budgetMin, budgetMax, currency,
  rooms[], moveIn, rentTerm, wishes[], description,
  status (active | paused | expired | closed), expiresAt, closedAt, createdAt

Response
  id, listingId, authorId, address, price, rooms, area, floor,
  availableFrom, photos[], commission, deposit, minTerm,
  petsAllowed, comment,
  status (sent | viewed | accepted | declined | withdrawn), createdAt

Conversation
  id, responseId, tenantId, agentId, createdAt

Message
  id, conversationId, senderId, text, readAt, createdAt

Notification
  id, userId, type, payload, readAt, createdAt

Favorite
  userId, listingId, createdAt

Report
  id, reporterId, targetType (listing | response | user), targetId,
  reason, comment, createdAt

RefreshToken / EmailToken
  id, userId, tokenHash, type, expiresAt
```

## 6. API (NestJS)

Modules: `auth`, `users`, `profiles`, `listings`, `responses`, `conversations`, `notifications`, `favorites`, `reports`, `files`, `mail`.

```
POST   /auth/register
POST   /auth/login
POST   /auth/refresh
POST   /auth/logout
POST   /auth/verify-email
POST   /auth/forgot-password
POST   /auth/reset-password

GET    /me                        account and own profile
PUT    /me/profile                create or update the profile, completes onboarding
POST   /me/avatar                 upload a photo (multipart, up to 5 MB)
DELETE /me/avatar
GET    /me/settings
PATCH  /me/settings
PATCH  /me/password
DELETE /me

GET    /users/:id

GET    /listings                  feed with filters (realtor, owner)
POST   /listings                  create (tenant)
GET    /listings/my               own listings (tenant)
GET    /listings/:id
PUT    /listings/:id              edit an open listing (author)
POST   /listings/:id/extend       30 more days, reopens an expired listing
PATCH  /listings/:id/status       active / paused / closed

GET    /dictionaries/cities       cities and districts with uk and en names

GET    /listings/:id/responses    responses to a listing (tenant, listing author)
POST   /listings/:id/responses    respond (realtor, owner)
GET    /responses/my              own responses
PATCH  /responses/:id/status      accept / decline / withdraw

GET    /conversations
GET    /conversations/:id/messages
POST   /conversations/:id/messages
POST   /conversations/:id/read

GET    /notifications
POST   /notifications/read

GET    /favorites
POST   /favorites/:listingId
DELETE /favorites/:listingId

POST   /reports
POST   /files                     response photos upload to S3 (SeaweedFS)
GET    /files/avatars/:file       serve a processed avatar
```

Validation with `class-validator`, documentation with Swagger (`/api/docs`).

## 7. Screens (Vue)

| # | Screen | Role |
|---|---|---|
| 1 | Landing page | all |
| 2 | Sign-up with role selection | guest |
| 3 | Sign-in, password recovery | guest |
| 4 | Email confirmation | guest |
| 5 | Onboarding (multi-step form) | all |
| 6 | Listing feed with filters | realtor, owner |
| 7 | Listing page and response form | realtor, owner |
| 8 | My listings | tenant |
| 9 | Create and edit listing | tenant |
| 10 | Responses to a listing | tenant |
| 11 | My responses | realtor, owner |
| 12 | Favorites | realtor, owner |
| 13 | Messages: list and conversation | all |
| 14 | Profile: own and other user's | all |
| 15 | Settings | all |
| 16 | Notifications | all |

**Pinia stores:** `auth`, `profile`, `listings`, `responses`, `conversations`, `notifications`, `favorites`.

**Composables:** `useFilters` (URL sync), `usePagination`, `useMultiStepForm`, `usePolling`, `useFileUpload`, `useRoleAccess`.

**Shared components:** `ListingCard`, `ResponseCard`, `BudgetRange`, `ChipSelect`, `StepForm`, `AvatarUpload`, `EmptyState`, `StatusBadge`.

## 8. Stack and architecture

**Frontend:** Vue 3, TypeScript, Vite, Vue Router, Pinia, VeeValidate + Zod, Axios, Vitest + Vue Test Utils.

**Backend:** NestJS, TypeScript, PostgreSQL, Prisma, Passport JWT, class-validator, Swagger, Nodemailer, Jest.

**Repository structure:**
```
arendator-web/
  apps/
    web/          Vue
    api/          NestJS
  docs/
  docker-compose.yml
  docker-compose.prod.yml
  .env.example
  README.md
```

**Docker Compose services:**
| Service | Purpose |
|---|---|
| `web` | Vite dev server; nginx serving static files in production |
| `api` | NestJS |
| `postgres` | database, named volume |
| `storage` | SeaweedFS, S3-compatible storage for photos, named volume |
| `storage-init` | one-off job that creates the bucket |
| `mailpit` | catches outgoing emails in development, web UI to view them |

Practices:
- multi-stage Dockerfiles for `web` and `api`;
- configuration via `.env`, only `.env.example` is committed;
- dedicated network: `postgres` and `storage` are not exposed outside, except the ports needed in dev;
- healthcheck on `postgres`, `api` waits for it via `depends_on: condition: service_healthy`;
- hot reload in dev via bind-mounted sources;
- Prisma migrations run on `api` startup.

## 9. Out of MVP scope

- Online payments and paid features.
- Reviews and ratings.
- Map.
- Document and ownership verification.
- Saved searches with email digests.
- Real-time chat over WebSocket, chat attachments.
- Moderation admin panel.
- Sign-in with Google and other social networks.
- Mobile app.
- Role switching and multiple roles per account.

## 10. Development stages

| Stage | Scope | PDP link |
|---|---|---|
| 0. Infrastructure | Monorepo, Vue and NestJS projects, Dockerfiles, docker-compose with `postgres`, `mailpit`, `storage`, `.env.example`, README | Docker: 2, 3, 4, 5 |
| 1. Authentication | Sign-up with roles, sign-in, refresh, email confirmation, password reset, guards | Vue: Pinia (`auth`), router guards, tests |
| 2. Onboarding and profile | Multi-step questionnaire, profile, photo upload | Vue: `useMultiStepForm`, `useFileUpload`, components |
| 3. Listings | Listing CRUD, statuses, auto-archive | Vue: feature module, `ChipSelect`, `BudgetRange` |
| 4. Feed and filters | Feed, filters, URL sync, pagination, favorites | Vue: `useFilters`, `usePagination`, filter tests |
| 5. Responses | Creating responses, statuses, comparing responses | Vue: module, Pinia (`responses`) |
| 6. Messages and notifications | Conversations, polling, in-app and email notifications | Vue: `usePolling`; Docker: `mailpit` |
| 7. Settings and polish | Settings, privacy, account deletion, reports, empty states, responsive layout | Vue: code quality, tests |
| 8. Production build | `docker-compose.prod.yml`, nginx, final documentation | Docker: best practices, documentation |

## 11. MVP definition of done

- `docker compose up` starts the whole project from scratch with one command.
- A tenant can complete the full flow: sign-up → questionnaire → listing → response accepted → chat.
- A realtor or owner can complete the full flow: sign-up → filtered feed → response → chat.
- Role-based access is enforced on both the frontend and the backend.
- Contacts stay hidden until a response is accepted.
- Sign-up, password reset and response emails are visible in Mailpit.
- Core logic is covered by tests: authentication, filters, response statuses, questionnaire validation.
- README describes how to run the project, environment variables and architecture decisions.
