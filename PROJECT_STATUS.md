# Project status
- Phase: 2 complete. Next: Phase 3 (educational backend and content).
- Repository: med-salem7/ATC-Learning (private), default branch `main`.

## Implemented
- Phase 1: monorepo, API and React shells, PostgreSQL roles, configuration, logging, errors, validation.
- Phase 2 (API only): the five authentication states, recovery codes, sessions, CSRF, rate limits, password change and reset,
  account deletion, own profile, hourly purge, operator 2FA reset. Account pages come in Phase 4.

## Verified in Phase 2
- Backend tests 96/96 against PostgreSQL, frontend 7/7, Playwright 6/6; build, typecheck, lint pass; `npm audit`: 0.
- Four protections were removed on purpose (2FA guard, replay, CSRF, single-use recovery code): tests failed each time.
- The built server completed register → email over SMTP → verify → 2FA → access → logout, with DNS stubbed.
- The breached-password check works against the live service: two breached passwords refused, one random one accepted.

## Not verified (impossible from the build environment)
- Live MX lookups, delivery through a real email provider.
- `infra/docker-compose.dev.yml` (no Docker daemon).
- Tunisian national provisions, official syllabus, current Annex 11 edition.

## Not implemented (later phases)
Profile pictures, content, quizzes, account pages, 3D, HTTPS enforcement and frontend security headers.

After a context reset read this file, TASKS.md, DECISIONS.md and docs/, then check the actual code.
