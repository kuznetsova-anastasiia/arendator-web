# Profiles and photos

This document describes the profile questionnaire, profile pages and photo uploads.

## Data

| Table | Owner | Fields |
|---|---|---|
| `tenant_profiles` | tenant | name, birth date, living with, people count, pets, pets comment, smoking, occupation, about |
| `agent_profiles` | realtor, owner | name, phone, agency, experience years, about |
| `users.avatar_key` | every user | S3 key of the processed photo |

Each profile table uses `user_id` as its primary key, so a user has at most one profile. The photo belongs to the user rather than to the profile, so it can be uploaded before the profile is saved.

Saving a profile for the first time sets `users.onboarding_completed` to `true`.

## Validation

`PUT /api/me/profile` has one body for tenants and another for realtors and owners. The global `ValidationPipe` cannot know which one to use, so `UsersService` picks the DTO by the user's role and calls `validateBody()` from `common/validation.ts`. The rules and the error format are the same as for any other endpoint.

Rules on top of field types:

| Rule | Error |
|---|---|
| Age from 18 to 100, and the date must exist (no 30 February) | `birthDate: isAdultBirthDate` |
| Living alone means exactly 1 person; with a partner, children or friends means at least 2 | `peopleCount: matchesLivingWith` |
| `pets` is a list of `cat`, `dog`, `other` without repeats, an empty list means no pets | `pets: isEnum`, `pets: arrayUnique` |
| `other` among the pets requires a comment | `petsComment: isNotEmpty` |
| Phone is normalized (spaces, dashes and brackets removed) and must have 10–15 digits | `phone: matches` |
| Tenant fields are rejected for agents and the reverse | `<field>: whitelistValidation` |
| Agency and experience are stored for realtors only and ignored for owners | — |

The frontend repeats these rules in `validation/profile.ts` to show errors before sending, and the backend stays the source of truth.

In the questionnaire pets are chips with several choice and a separate "None" chip. "None" is exclusive: choosing it clears the pets, choosing a pet clears "None" (`MultiChipSelect` with the `exclusive` prop). One of the chips must be chosen, so an empty answer is not mistaken for "no pets". The form sends "None" as an empty list.

## Views

| View | Returned by | Contains |
|---|---|---|
| `UserView` | auth endpoints | account data and `avatarUrl` |
| `MeView` | `GET /me`, `PUT /me/profile`, avatar endpoints | account data and the full own profile |
| `PublicProfileView` | `GET /users/:id` | name, photo, role, age range, household, about. No email, phone or birth date |

Age ranges: 18–24, 25–29, 30–34, 35–39, 40–49, 50–59, 60+.

`GET /users/:id` requires sign-in and returns 404 for users without a profile, unverified users and malformed ids.

## Photos

```
browser ──multipart──► POST /api/me/avatar
                         │ Multer: memory storage, 1 file, 5 MB limit  → 413 FILE_TOO_LARGE
                         │ sharp: detect format from file contents      → 400 FILE_INVALID_IMAGE
                         │ sharp: rotate by EXIF, crop to 512×512, WebP, strip metadata
                         ▼
                   S3 (SeaweedFS)  avatars/<uuid>.webp
                         │
                   users.avatar_key updated, previous file deleted
```

Decisions:

- **The format is read from the file contents**, not from the extension or the `Content-Type` header, which the client controls.
- **Metadata is removed.** Phone photos often carry GPS coordinates of the place where they were taken, which could reveal a home address.
- **Large images are refused before decoding** with `limitInputPixels`, so a small file that expands to a huge bitmap cannot exhaust server memory.
- **Every upload gets a new random key.** The URL changes with each photo, so it can be cached for a year (`Cache-Control: immutable`), and the key cannot be guessed.
- **Photos are served through the API** at `/api/files/avatars/<uuid>.webp`. The storage is not exposed to the internet, and the route accepts only names that match the key pattern.
- **nginx accepts request bodies up to 6 MB** (`client_max_body_size`), slightly above the 5 MB API limit to leave room for multipart overhead.

## Frontend

| Piece | Responsibility |
|---|---|
| `stores/profile.ts` | Loads and saves the profile, uploads and removes the photo, keeps `auth.user` in sync |
| `composables/useMultiStepForm.ts` | Steps, validation of the current step only, draft in `localStorage` |
| `composables/useFileUpload.ts` | Type and size check before upload, progress, error code |
| `components/profile/TenantProfileFields.vue`, `AgentProfileFields.vue` | Profile fields grouped in sections. The onboarding wizard shows one section per step, the profile page shows all of them |
| `components/profile/WizardShell.vue` | Shared wizard layout: steps, back, next, skip |
| `views/profile/OnboardingView.vue` | `/onboarding`, closed once the profile is filled in |
| `views/profile/ProfileView.vue` | `/profile`, own profile and photo |
| `views/profile/PublicProfileView.vue` | `/users/:id`, how other users see a profile |

Field components use `useField` from vee-validate. It finds the parent form through provide and inject, so the same fields work inside both the wizard and the profile editor without passing props.

After sign-in or email confirmation, `landingFor(user)` sends users without a profile to `/onboarding` and others to their cabinet.
