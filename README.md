# ATC-Learning

Independent, free revision platform for students of the Licence Nationale en Circulation Aérienne (Tunisia).

> Independent educational revision platform. Not officially affiliated with, endorsed by, or operated by OACA or École de l'Aviation de Borj El Amri. For academic revision only, never for live ATC operations.

**Status:** accounts, draft lessons, quizzes, progress, 3D modules and a bilingual module on aeronautical documentation work in the browser. Lessons have not been reviewed by an expert; see [PROJECT_STATUS.md](PROJECT_STATUS.md).

## Requirements
Node.js 22.22 or later, npm 10, PostgreSQL 16 (or Docker).

## Try it on your computer

1. Install [Git](https://git-scm.com), [Node.js](https://nodejs.org) 22.22 or later and [Docker Desktop](https://www.docker.com/products/docker-desktop/), then open Docker Desktop.
2. In this folder, run `npm run local` (in Windows PowerShell: `npm.cmd run local`) and wait for "The platform is ready". The first time takes several minutes.
3. Open http://localhost:5173 and create an account. The confirmation email does not leave your computer: read it in the mailbox, normally http://localhost:8025 (the address is shown at the start).

You need an authenticator app for 2FA, and an internet connection when creating an account: addresses at domains that cannot receive email are refused. Ctrl+C stops the platform; `npm run local` starts it again with the same data. Passwords and keys are generated in `apps/backend/.env`: do not delete or share this file.

## Local installation by hand, for development

1. Install dependencies: `npm ci`
2. Choose two different passwords and create the database roles and databases.

   With your own PostgreSQL server (set `PGPASSWORD` to the superuser's password if needed):

   ```bash
   PGHOST=127.0.0.1 ATC_APP_PASSWORD=... ATC_MIGRATOR_PASSWORD=... \
     ATC_DATABASES="atc_learning atc_learning_test atc_learning_e2e_test" ATC_ALLOW_SHADOW_DB=true \
     infra/postgres/bootstrap.sh
   ```

   Or with Docker (the script runs on first start):

   ```bash
   POSTGRES_PASSWORD=... ATC_APP_PASSWORD=... ATC_MIGRATOR_PASSWORD=... \
     docker compose -f infra/docker-compose.dev.yml up -d
   ```

3. `cp apps/backend/.env.example apps/backend/.env`, then put in the two passwords and two different keys, each generated with `openssl rand -base64 32`. Set `UPLOAD_DIR` to a writable absolute path outside this folder. Sending email needs an SMTP server at `SMTP_URL`; any local mail catcher will do.
4. Apply migrations and load the lessons: `npm run db:migrate && npm run build && npm run db:seed`
5. Start everything: `npm run dev`, then open http://localhost:5173

## Commands

| Command | Purpose |
|---|---|
| `npm run local` | Install, prepare and start everything on one computer |
| `npm run build` | Production build of all packages |
| `npm run typecheck` / `npm run lint` | Static checks |
| `npm test` | Unit and integration tests (needs the `_test` database) |
| `npm run test:e2e` | Browser tests against the production build (run `build` first; needs the `_e2e_test` database; first time: `npx playwright install chromium`) |
| `npm run content:check` | Validate lessons and quizzes, list what is missing |
| `npm run db:seed` | Load `content/` into the database (after `build`; repeat after every content change) |
| `npm run db:migrate:dev -w @atc/backend -- --name <name>` | Create a migration. Add `GRANT`s for new tables to it |

## Production
Installation, updates, backups and recovery: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Do not open the site to the public before finishing the list at its end.

## Operator tasks

A student who lost both their authenticator and all recovery codes cannot log in. After checking their identity outside the platform (after `npm run build`):

```bash
npm run operator:reset-2fa -w @atc/backend -- student@example.org
```

## Documentation
[Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [API](docs/API.md) · [Security](docs/SECURITY.md) · [Content](docs/CONTENT.md) · [Governance](docs/GOVERNANCE.md) · [Deployment](docs/DEPLOYMENT.md) · [Security audit](docs/SECURITY_AUDIT.md) · [Final report](docs/FINAL_REPORT.md) · [Decisions](DECISIONS.md) · [Tasks](TASKS.md)
