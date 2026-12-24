# ATC-Learning

Independent, free revision platform for students of the Licence Nationale en Circulation Aérienne (Tunisia).

> Independent educational revision platform. Not officially affiliated with, endorsed by, or operated by OACA or École de l'Aviation de Borj El Amri. For academic revision only, never for live ATC operations.

**Status:** foundation only. No accounts or lessons yet; see [PROJECT_STATUS.md](PROJECT_STATUS.md).

## Requirements
Node.js 22.22 or later, npm 10, PostgreSQL 16 (or Docker).

## Local installation

1. Install dependencies: `npm ci`
2. Choose two different passwords and create the database roles and databases.

   With your own PostgreSQL server (set `PGPASSWORD` to the superuser's password if needed):

   ```bash
   PGHOST=127.0.0.1 ATC_APP_PASSWORD=... ATC_MIGRATOR_PASSWORD=... \
     ATC_DATABASES="atc_learning atc_learning_test" ATC_ALLOW_SHADOW_DB=true \
     infra/postgres/bootstrap.sh
   ```

   Or with Docker (the script runs on first start):

   ```bash
   POSTGRES_PASSWORD=... ATC_APP_PASSWORD=... ATC_MIGRATOR_PASSWORD=... \
     docker compose -f infra/docker-compose.dev.yml up -d
   ```

3. `cp apps/backend/.env.example apps/backend/.env`, then put the two passwords in it.
4. Apply migrations: `npm run db:migrate`
5. Start everything: `npm run dev`, then open http://localhost:5173

## Commands

| Command | Purpose |
|---|---|
| `npm run build` | Production build of all packages |
| `npm run typecheck` / `npm run lint` | Static checks |
| `npm test` | Unit and integration tests (needs the `_test` database) |
| `npm run test:e2e` | Browser tests against the production build (run `build` first; first time: `npx playwright install chromium`) |
| `npm run db:migrate:dev -w @atc/backend -- --name <name>` | Create a migration. Add `GRANT`s for new tables to it |

## Documentation
[Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [API](docs/API.md) · [Security](docs/SECURITY.md) · [Decisions](DECISIONS.md) · [Tasks](TASKS.md)
