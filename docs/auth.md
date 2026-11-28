# Authentication

This document describes how sign-up, sign-in and sessions work in Arendator.

## Overview

| Piece | Where it lives | Lifetime | Readable by JavaScript |
|---|---|---|---|
| Access token (JWT) | Frontend memory only | 15 minutes | Yes, but never persisted |
| Refresh token (random string) | `refresh_token` httpOnly cookie, path `/api/auth` | 30 days | No |
| Email tokens (verify, reset) | Link in an email | 24 hours / 1 hour | Only from the URL, removed right away |

The database never stores raw tokens. Refresh and email tokens are stored as SHA-256 hashes, so a database leak does not give working tokens. Passwords are hashed with argon2id.

## Roles

| Role | Can |
|---|---|
| `tenant` | Publish rental requests, review responses |
| `realtor` | Browse requests, respond with offers and commission terms |
| `owner` | Browse requests, respond with offers |

The role is chosen at sign-up and is part of the access token payload (`{ sub, role }`).

## Flows

### Sign-up and email confirmation

```
POST /api/auth/register  ──►  user created, verification email sent  ──►  204
          │
          ▼
email link: /verify-email?token=…
          │
          ▼
POST /api/auth/verify-email  ──►  email marked as verified, session started  ──►  200 + cookie
```

Users cannot sign in until the email is confirmed. Sign-in returns `403 AUTH_EMAIL_NOT_VERIFIED`, and the frontend offers to send the email again. A new verification email invalidates the previous link.

### Sign-in

```
POST /api/auth/login  ──►  200 { accessToken, expiresIn, user } + refresh_token cookie
```

A wrong password and an unknown email return the same `401 AUTH_INVALID_CREDENTIALS`. For an unknown email the password is still checked against a dummy hash, so the response time does not reveal whether the account exists.

### Session refresh and rotation

```
POST /api/auth/refresh  (cookie)  ──►  old refresh token revoked, new one issued  ──►  200 + new cookie
```

Every refresh rotates the token. If a revoked token is used again, it is treated as theft and every session of the user is revoked. The only exception is a 10-second grace window: two browser tabs that refresh at the same moment should not sign each other out. A failed refresh does not clear the cookie, so a losing tab can retry with the cookie the winning tab has just received.

### Password reset

```
POST /api/auth/forgot-password  ──►  204 (always)
email link: /reset-password?token=…
POST /api/auth/reset-password  ──►  password changed, all sessions revoked  ──►  204
```

`forgot-password` and `resend-verification` always return 204, so they cannot be used to check which emails are registered. A successful reset also confirms the email, because the user has just proved access to the mailbox.

## Endpoints

| Method | Path | Auth | Rate limit | Response |
|---|---|---|---|---|
| POST | `/api/auth/register` | public | 5/min | 204 |
| POST | `/api/auth/login` | public | 10/min | 200 session |
| POST | `/api/auth/refresh` | refresh cookie | 30/min | 200 session |
| POST | `/api/auth/logout` | refresh cookie | 100/min | 204 |
| POST | `/api/auth/verify-email` | public | 10/min | 200 session |
| POST | `/api/auth/resend-verification` | public | 3/min | 204 |
| POST | `/api/auth/forgot-password` | public | 3/min | 204 |
| POST | `/api/auth/reset-password` | public | 10/min | 204 |
| GET | `/api/me` | access token | 100/min | 200 user |

Full request and response schemas are in Swagger at `/api/docs`.

## Errors

Every error has the same shape. The frontend translates `code`, so the API does not depend on interface languages.

```json
{
  "statusCode": 409,
  "code": "AUTH_EMAIL_TAKEN",
  "message": "Email is already registered"
}
```

Validation errors also list the failed fields:

```json
{
  "statusCode": 400,
  "code": "VALIDATION_FAILED",
  "message": "Validation failed",
  "details": [{ "field": "email", "rules": ["isEmail"] }]
}
```

| Code | Status | Meaning |
|---|---|---|
| `VALIDATION_FAILED` | 400 | Request body is invalid |
| `AUTH_INVALID_TOKEN` | 400 / 401 | Email link or refresh token is invalid, used or expired |
| `AUTH_INVALID_CREDENTIALS` | 401 | Wrong email or password |
| `AUTH_UNAUTHORIZED` | 401 | Missing or invalid access token |
| `AUTH_EMAIL_NOT_VERIFIED` | 403 | Email must be confirmed before sign-in |
| `AUTH_FORBIDDEN` | 403 | Role is not allowed to access the route |
| `AUTH_EMAIL_TAKEN` | 409 | Account with this email already exists |
| `TOO_MANY_REQUESTS` | 429 | Rate limit exceeded |

## Backend structure

| File | Responsibility |
|---|---|
| `auth/auth.service.ts` | Sign-up, sign-in, rotation, email tokens, password reset |
| `auth/auth.controller.ts` | Routes, cookies, rate limits |
| `auth/guards/jwt-auth.guard.ts` | Global guard: every route needs an access token unless marked `@Public()` |
| `auth/guards/roles.guard.ts` | Global guard: checks `@Roles(...)` |
| `auth/decorators/auth.decorators.ts` | `@Public()`, `@Roles()`, `@CurrentUser()` |
| `common/all-exceptions.filter.ts` | Converts every error to the shape above |
| `mail/` | Nodemailer transport and localized email templates |

Routes are private by default. A new controller is protected without extra code, and a public route has to be marked explicitly.

## Frontend structure

| File | Responsibility |
|---|---|
| `api/http.ts` | Axios instance. Adds the access token, refreshes once on 401 and retries. Concurrent 401 responses share one refresh request |
| `stores/auth.ts` | Pinia store: current user, sign-in, sign-out, session restore on page load |
| `router/access.ts` | Pure function that decides whether a route can be opened, plus open-redirect protection |
| `views/auth/` | Sign-up, sign-in, check email, confirm email, forgot and reset password pages |

Route access is declared in route meta:

```ts
{ path: '/feed', meta: { roles: ['realtor', 'owner'] } }
{ path: '/login', meta: { guestOnly: true } }
```

On page load the store restores the session only if `localStorage` has the `arendator.hasSession` flag. The flag contains no token. It only saves guests from a refresh request that would fail anyway.

## Localization

The interface supports Ukrainian (default) and English. The language is detected from the stored choice, then from the browser languages, then falls back to Ukrainian. The language chosen at sign-up is saved as `users.locale` and used for emails.
