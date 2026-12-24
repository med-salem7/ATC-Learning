# Project status
- Phase: 3 complete as drafts. Next: Phase 4 (frontend).
- Repository: med-salem7/ATC-Learning (private), default branch `main`.

## Implemented
- Phase 1: monorepo, API and React shells, PostgreSQL roles, configuration, logging, errors, validation.
- Phase 2 (API only): the five authentication states, recovery codes, sessions, CSRF, rate limits, password change and reset,
  account deletion, own profile, hourly purge, operator 2FA reset. Account pages come in Phase 4.
- Phase 3 (API only): catalogue, search, reading progress, completion, bookmarks, quizzes with history, dashboard figures, profile pictures, content seed.

## Content
- 24 subjects as specified, 62 topics. 28 lessons and 24 quizzes (148 questions): every subject has at least one of each.
- 34 topics have no lesson yet. 20 topics are proposals, because the specification names none for their subjects.
- **No lesson has been reviewed by a qualified person.** ICAO figures were read in the editions cited; Tunisian rules were not consulted.
- Known gaps: Doc 4444 Amendment 14, Annex 2 Amendment 49, PANS-MET and PANS-AIM have not been read.

## Verified in Phase 3
- Backend tests 160/160 against PostgreSQL, frontend 7/7, Playwright 6/6; build, typecheck, lint pass; `npm audit`: 0.
- Four protections were removed on purpose (answer hiding, attempt ownership, row lock, answer lock): tests failed each time.
- On a new database: migrations, seed, then one student opened all 28 lessons and completed all 24 quizzes.

## Not verified (impossible from the build environment)
- Live MX lookups, delivery through a real email provider.
- `infra/docker-compose.dev.yml` (no Docker daemon).
- Tunisian national provisions, official syllabus.

## Known limits
- `pg` prints a deprecation warning caused by Prisma's own adapter. Harmless with pg 8; check it before moving to pg 9.
- A crash between saving a picture and updating the user leaves an unused file in `UPLOAD_DIR`.

## Not implemented (later phases)
Account and learning pages, 3D, HTTPS enforcement and frontend security headers.

After a context reset read this file, TASKS.md, DECISIONS.md and docs/, then check the actual code.
