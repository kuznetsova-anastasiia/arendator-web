# Docker

Development setup is described in the [README](../README.md). This document covers the production setup, the reasons behind it and a cheat sheet of Docker commands used in the project.

## Two Compose files

| | `docker-compose.yml` | `docker-compose.prod.yml` |
|---|---|---|
| Purpose | Local development | Production-like run |
| Images | `dev` stages, sources bind-mounted, hot reload | `prod` stages, only compiled code |
| Web | Vite dev server, port 5173 | nginx, port 8080 |
| Exposed ports | web, api, and database, storage and Mailpit on `127.0.0.1` | only `web` |
| Secrets | Development defaults, starts without `.env` | Required, Compose refuses to start without them |
| Migrations | On `api` startup | Separate one-off `migrate` service |
| Emails | Mailpit | Real SMTP server, Mailpit only with `--profile mail` |
| Project name | `arendator` | `arendator-prod`, so volumes never mix with development data |

## Running the production stack

```bash
cp .env.prod.example .env.prod
```

Fill in the empty values in `.env.prod`. Secrets can be generated with `openssl rand -hex 32`.

| Variable | Required | Description |
|---|---|---|
| `APP_URL` | yes | Public URL of the site, used in email links and for CORS |
| `POSTGRES_PASSWORD` | yes | Database password |
| `JWT_ACCESS_SECRET` | yes | At least 32 characters |
| `S3_ACCESS_KEY`, `S3_SECRET_KEY` | yes | Storage credentials |
| `SMTP_HOST`, `MAIL_FROM` | yes | Mail server and sender |
| `SMTP_PORT`, `SMTP_SECURE` | no, `587` and `false` | `SMTP_SECURE=true` for port 465 |
| `SMTP_USER`, `SMTP_PASSWORD` | no | Leave empty for a server without authentication |
| `COOKIE_SECURE` | no, `true` | Sends the refresh cookie over HTTPS only. Browsers also accept it on `http://localhost` |
| `WEB_PORT` | no, `8080` | Host port of nginx |
| `APP_VERSION` | no, `latest` | Image tag |

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build --wait
```

The app is available at http://localhost:8080. To try it locally without a real mail server, set `SMTP_HOST=mailpit`, `SMTP_PORT=1025` and add the mail profile:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod --profile mail up -d --build --wait
```

Caught emails are then shown at http://localhost:8026 (`MAILPIT_UI_PORT`).

Startup order:

```
postgres (healthy) ──► migrate (exits 0) ──┐
storage (healthy) ──► storage-init (exits 0) ┴─► api (healthy) ──► web
```

## Production decisions

**Required secrets.** Variables like `${JWT_ACCESS_SECRET:?Set JWT_ACCESS_SECRET}` have no default. If one is missing, `docker compose` stops before creating any container and prints which variable to set. A production stack can never start with the development JWT secret or database password.

**Migrations as a one-off job.** The `migrate` service runs `prisma migrate deploy` and exits, the same way `storage-init` creates the bucket. `api` starts only after it finishes successfully (`service_completed_successfully`). This keeps the Prisma CLI out of the API image and avoids several API replicas running migrations at the same time.

**Smaller API image.** Production dependencies are installed in a separate `prod-deps` stage with `npm ci --omit=dev --ignore-scripts`. The Prisma CLI is a dev dependency, but npm still installs it because `@prisma/client` declares it as an optional peer, so the stage removes it explicitly with `npm uninstall prisma`. Build tools, the Prisma CLI, Prisma Studio and their dependencies never reach the final image.

| Image | Before | After |
|---|---|---|
| `api` | 915 MB | 590 MB |
| `web` | 93 MB | 83 MB |

Most of the remaining API size is the Node.js runtime and the Prisma query compiler.

**Non-root containers.** The API runs as the `node` user. The web image is based on `nginxinc/nginx-unprivileged`, which runs nginx as the `nginx` user and listens on port 8080, because ports below 1024 need root. Application files are owned by root, so the running process cannot change its own code.

**Read-only file system.** `api` and `web` run with `read_only: true`. Only `/tmp` is writable (`tmpfs`, kept in memory). An attacker who gets code execution cannot write files into the container. `no-new-privileges` prevents a process from gaining more privileges through setuid binaries.

**Internal network.** The `backend` network is `internal: true`: `postgres` and `storage` have no access to the internet and no published ports. `api` is in both networks, so it can reach the database and also an external SMTP server through `frontend`.

**nginx.**

- `resolver 127.0.0.11` (the Docker DNS server) with `proxy_pass $api_upstream` makes nginx resolve `api` on each request instead of once at startup. Without it nginx fails to start if `api` is not running yet, and keeps an old IP address after `api` is recreated. With it nginx starts anyway, answers `502` for `/api` while the API is down and recovers on its own.
- `/assets/` files have a content hash in their names, so they are cached for a year (`immutable`). `index.html` is served with `no-cache`, so a new deploy is picked up on the next visit.
- gzip for text assets, `server_tokens off`, and security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`). The headers live in `security-headers.conf` and are included in every location that sets its own headers, because `add_header` inside a location replaces the server level headers instead of adding to them.
- `/healthz` answers without touching the API, so the web health check does not depend on the backend.

**Health checks and restarts.** Every long-running service has a health check and `restart: unless-stopped`. `--wait` makes `docker compose up` return only when all services are healthy, which is handy in scripts.

**Log rotation.** The default `json-file` logging driver keeps logs forever. Production services keep at most 3 files of 10 MB each.

**Image tags.** Images are tagged with `APP_VERSION` (for example a git commit or a release number), so a previous version can be started again by changing one variable.

## Command cheat sheet

### Images

| Command | What it does |
|---|---|
| `docker build --target prod -t arendator-api apps/api` | Builds one stage of a multi-stage Dockerfile |
| `docker images` | Lists local images and their sizes |
| `docker history arendator-api` | Shows each layer and its size, useful to find what makes an image large |
| `docker run --rm -it --entrypoint sh arendator-api` | Opens a shell in a new container from the image, removes it on exit |
| `docker image prune` | Deletes dangling images left after rebuilds |

### Compose

| Command | What it does |
|---|---|
| `docker compose config` | Prints the final configuration with variables substituted, fails on missing required ones |
| `docker compose up -d --build --wait` | Builds, starts in the background and waits for health checks |
| `docker compose up -d --build -V` | Same, but recreates anonymous volumes, for example `node_modules` after a dependency change |
| `docker compose ps -a` | Shows services, including finished one-off jobs and their exit codes |
| `docker compose logs -f api` | Follows the logs of one service |
| `docker compose exec api sh` | Opens a shell in a running container |
| `docker compose run --rm migrate` | Runs a one-off service again |
| `docker compose restart web` | Restarts a service without recreating it |
| `docker compose down` | Stops and removes containers and networks, keeps volumes |
| `docker compose down -v` | Also removes named volumes, deleting all data |
| `docker compose -f docker-compose.prod.yml --env-file .env.prod <command>` | Any of the above for the production stack |

### Volumes and networks

| Command | What it does |
|---|---|
| `docker volume ls` | Lists volumes, for example `arendator_postgres_data` |
| `docker volume inspect arendator_postgres_data` | Shows where a volume is stored |
| `docker network ls` | Lists networks created by Compose |
| `docker network inspect arendator_backend` | Shows which containers are connected to a network |

### Debugging

| Command | What it does |
|---|---|
| `docker compose exec postgres psql -U arendator` | Opens a database console |
| `docker inspect --format '{{json .State.Health}}' <container>` | Shows the last health check results |
| `docker stats` | Live CPU and memory usage per container |
| `docker system df` | Disk space used by images, containers, volumes and build cache |
