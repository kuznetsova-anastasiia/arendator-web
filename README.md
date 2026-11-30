# Arendator

A rental marketplace with reverse listings: tenants describe the apartment they are looking for, and realtors and owners respond with offers.

| Document | Contents |
|---|---|
| [docs/mvp.md](docs/mvp.md) | Product scope and development stages |
| [docs/auth.md](docs/auth.md) | Authentication, sessions, roles and error codes |
| [docs/profile.md](docs/profile.md) | Profile questionnaire, public profiles and photo processing |
| [docs/listings.md](docs/listings.md) | Tenant requests: fields, statuses, limits and expiry |
| [docs/feed.md](docs/feed.md) | Requests feed: filters, URL sync and pagination |
| [docs/docker.md](docs/docker.md) | Production setup, Docker decisions and command cheat sheet |

## Stack

| Part | Technologies |
|---|---|
| Frontend (`apps/web`) | Vue 3, TypeScript, Vite, Vue Router, Pinia, vue-i18n, VeeValidate, Zod, Axios, Vitest |
| Backend (`apps/api`) | NestJS, TypeScript, Prisma, PostgreSQL, JWT, argon2, Nodemailer, AWS SDK (S3), sharp, Swagger, Zod, Vitest |
| Infrastructure | Docker, Docker Compose, PostgreSQL, SeaweedFS (S3), Mailpit, nginx |

## Quick start

Requirements: Docker Desktop (or Docker Engine with the Compose plugin).

```bash
docker compose up --build
```

The first start takes a few minutes while images are built. After that:

| Service | URL |
|---|---|
| Web app | http://localhost:5173 |
| API | http://localhost:3000/api |
| API health check | http://localhost:3000/api/health |
| Swagger docs | http://localhost:3000/api/docs |
| Mailpit (caught emails) | http://localhost:8025 |
| S3 storage | http://localhost:8333 |
| PostgreSQL | localhost:5432 |

Sign up at http://localhost:5173/register, then open the confirmation email in Mailpit at http://localhost:8025.

The project works without a `.env` file because every variable has a default. To override ports or credentials, copy the example file and edit it:

```bash
cp .env.example .env
```

## Services

```
                 frontend network            backend network
 browser ──► web (Vite) ──/api──► api (NestJS) ──► postgres
                                        │ ────────► storage (SeaweedFS) ◄── storage-init
                                        └─────────► mailpit
```

| Service | Image | Purpose |
|---|---|---|
| `web` | built from `apps/web` | Vite dev server with hot reload. Proxies `/api` requests to `api` |
| `api` | built from `apps/api` | NestJS API. Applies Prisma migrations on startup |
| `postgres` | `postgres:18-alpine` | Main database and the `arendator_test` database for e2e tests |
| `storage` | `chrislusf/seaweedfs` | S3-compatible storage for apartment photos and avatars |
| `storage-init` | `chrislusf/seaweedfs` | One-off job that creates the bucket if it does not exist, then exits |
| `mailpit` | `axllent/mailpit` | Catches all outgoing emails in development and shows them in a web UI |

## Common commands

| Task | Command |
|---|---|
| Start everything | `docker compose up --build` |
| Start in the background | `docker compose up -d --build` |
| Start and wait until all services are healthy | `docker compose up -d --build --wait` |
| Show service status | `docker compose ps` |
| Follow API logs | `docker compose logs -f api` |
| Open a shell in the API container | `docker compose exec api sh` |
| Create a Prisma migration | `docker compose exec api npx prisma migrate dev --name <name>` |
| Regenerate the Prisma client after a schema change | `docker compose exec api npx prisma generate` |
| Run API unit tests | `docker compose exec api npm test` |
| Run API e2e tests (uses `arendator_test`) | `docker compose exec api npm run test:e2e` |
| Run web tests | `docker compose exec web npx vitest run` |
| Stop everything | `docker compose down` |
| Stop and delete all data | `docker compose down -v` |
| Reinstall dependencies after `package.json` changes | `docker compose up -d --build -V` |

## Environment variables

Root `.env` (read by Docker Compose):

| Variable | Default | Description |
|---|---|---|
| `WEB_PORT` | `5173` | Host port of the web app |
| `API_PORT` | `3000` | Host port of the API |
| `POSTGRES_USER` | `arendator` | Database user |
| `POSTGRES_PASSWORD` | `arendator` | Database password |
| `POSTGRES_DB` | `arendator` | Database name |
| `POSTGRES_PORT` | `5432` | Host port of PostgreSQL |
| `S3_BUCKET` | `arendator` | Bucket for uploaded files |
| `S3_ACCESS_KEY` | `arendator` | S3 access key |
| `S3_SECRET_KEY` | `arendator-secret` | S3 secret key |
| `S3_PORT` | `8333` | Host port of the S3 API |
| `MAILPIT_UI_PORT` | `8025` | Host port of the Mailpit UI |
| `JWT_ACCESS_SECRET` | development value | Secret for signing access tokens, at least 32 characters. Must be changed in production |
| `JWT_ACCESS_TTL_SECONDS` | `900` | Access token lifetime |
| `REFRESH_TOKEN_TTL_DAYS` | `30` | Refresh token lifetime |
| `MAIL_FROM` | `Arendator <no-reply@arendator.local>` | Sender of outgoing emails |

The API builds its own variables (`DATABASE_URL`, `SMTP_HOST`, `S3_ENDPOINT` and others) from these values in `docker-compose.yml`. All API variables are validated with Zod on startup (`apps/api/src/config/env.ts`), so a missing or invalid value stops the API with a clear error instead of failing later at runtime.

## Docker setup decisions

**Separate dependencies per app.** `apps/web` and `apps/api` each have their own `package.json` and lock file instead of a shared npm workspace. Each image is built only from its own folder, so the web image never installs backend packages and the reverse.

**Multi-stage Dockerfiles.** Each Dockerfile has several stages:

| Stage | Used for | What it does |
|---|---|---|
| `deps` | shared | Installs dependencies from the lock file with `npm ci` |
| `dev` | `docker-compose.yml` | Runs the dev server with hot reload |
| `migrate` | `docker-compose.prod.yml`, API only | Applies Prisma migrations and exits |
| `build` | production | Compiles the app |
| `prod-deps` | production, API only | Installs runtime dependencies only |
| `prod` | production | Minimal runtime image with only the compiled code |

Dependency files are copied before the source code, so Docker reuses the cached `npm ci` layer until `package.json` or `package-lock.json` changes.

**Production images.** The web production image is unprivileged nginx serving static files (83 MB instead of about 700 MB for the dev image). The API production image contains only runtime dependencies and the compiled code (590 MB, down from 915 MB), and runs as the non-root `node` user. See [docs/docker.md](docs/docker.md) for the production stack.

**Hot reload.** In development the source folders are bind-mounted into the containers, so code changes on the host apply immediately. `node_modules` is kept in an anonymous volume so that packages installed for Linux inside the container are not overwritten by the host folder.

**Startup order.** `depends_on` with conditions makes services start in the right order: `api` waits until `postgres` is healthy, the bucket is created and `mailpit` is running; `web` waits until `api` is healthy. Health checks use `127.0.0.1` because `localhost` resolves to IPv6 inside Alpine images.

**Networks.** `web` is only in the `frontend` network and cannot reach the database directly. `postgres`, `storage` and `mailpit` are only in the `backend` network. Their host ports are bound to `127.0.0.1`, so they are reachable from this machine but not from the local network.

**Volumes.** Database and file storage data are kept in named volumes (`postgres_data`, `storage_data`) and survive `docker compose down`. `docker compose down -v` removes them.

**Configuration.** Secrets are never committed: `.env` is ignored by git and only `.env.example` is tracked. Every variable has a default in `docker-compose.yml`, so the project starts with a single command.

**Test database.** E2E tests run against a separate `arendator_test` database, so they never touch development data. It is created by `docker/postgres/init/01-create-test-db.sh`. Postgres runs init scripts only when its data volume is empty, so on an existing volume create it once:

```bash
docker compose exec postgres psql -U arendator -c 'CREATE DATABASE "arendator_test";'
```

**Object storage.** SeaweedFS is used for S3-compatible storage because MinIO no longer publishes free Docker images. Anonymous access is disabled, and credentials are passed through environment variables.

## Production

```bash
cp .env.prod.example .env.prod
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build --wait
```

Only nginx is published (http://localhost:8080), secrets are required, migrations run as a one-off job, containers are read-only and run as non-root users. Details: [docs/docker.md](docs/docker.md).

## Continuous integration

GitHub Actions (`.github/workflows/ci.yml`) runs on every push to `main` and on pull requests:

| Job | Checks |
|---|---|
| Web | Prettier, oxlint, ESLint, type check, unit and component tests, production build |
| API | Prettier, oxlint, build, unit tests, e2e tests against a PostgreSQL service container |
| Docker | Validates both Compose files, builds the `api`, `migrate` and `web` production images with layer cache |

## Running without Docker

Requires Node.js 24 (see `.nvmrc`) and running PostgreSQL, S3 and SMTP services.

```bash
cd apps/api && npm install && npm run start:dev
cd apps/web && npm install && npm run dev
```
