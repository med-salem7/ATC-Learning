# Project status
- Phase: 1 complete. Next: Phase 2 (authentication and security).
- Repository: med-salem7/ATC-Learning (private), default branch `main`.

## Implemented
Monorepo, strict TypeScript, Express API with health endpoints, React shell in French, PostgreSQL roles, identity tables
(no code uses them yet), configuration validation, redacted logging, central error handling, input validation.

## Verified in Phase 1
- Build, typecheck, lint: pass. Backend tests 28/28, frontend 7/7, Playwright 6/6 (desktop and mobile).
- `npm audit`: 0 vulnerabilities for backend, frontend and whole workspace.
- Fresh copy: `npm ci`, build and `npm run dev` work. Clean shutdown on SIGTERM.

## Not verified
- `infra/docker-compose.dev.yml` (no Docker daemon in the build environment).
- Tunisian national provisions, official syllabus, current Annex 11 edition.

## Not implemented (by design, later phases)
Authentication, rate limiting, CSRF, content, quizzes, 3D, HTTPS enforcement and frontend security headers.

After a context reset read this file, TASKS.md, DECISIONS.md and docs/, then check the actual code.
