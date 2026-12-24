# Project status
- Phase: 4 complete. Next: Phase 5 (3D modules).
- Repository: med-salem7/ATC-Learning (private), default branch `main`.

## Implemented
- Phase 1: monorepo, API and React shells, PostgreSQL roles, configuration, logging, errors, validation.
- Phase 2 (API only): the five authentication states, recovery codes, sessions, CSRF, rate limits, password change and reset,
  account deletion, own profile, hourly purge, operator 2FA reset.
- Phase 3 (API only): catalogue, search, reading progress, completion, bookmarks, quizzes with history, dashboard figures, profile pictures, content seed.
- Phase 4: all pages in French, for desktop and mobile: registration, email confirmation, 2FA setup, login, recovery codes, password reset, dashboard,
  subjects, title search, lessons with saved reading position, bookmarks, quizzes in both feedback modes, history, account.

## Content
- 24 subjects as specified, 62 topics. 28 lessons and 24 quizzes (148 questions): every subject has at least one of each.
- 34 topics have no lesson yet. 20 topics are proposals, because the specification names none for their subjects.
- **No lesson has been reviewed by a qualified person.** ICAO figures were read in the editions cited; Tunisian rules were not consulted.
- Known gaps: Doc 4444 Amendment 14, Annex 2 Amendment 49, PANS-MET and PANS-AIM have not been read.

## Verified in Phase 4
- Backend tests 160/160, frontend 19/19, Playwright 40/40 (20 tests, on desktop and mobile sizes); build, typecheck, lint pass; `npm audit`: 0.
- Every page, including all 28 lessons, passes axe without a violation and has no horizontal overflow, at both sizes.
- Two protections were removed on purpose (access by session stage, cache reset when the student changes): tests failed each time.

## Not verified (impossible from the build environment)
- Live MX lookups, delivery through a real email provider.
- `infra/docker-compose.dev.yml` (no Docker daemon).
- Tunisian national provisions, official syllabus.

## Known limits
- Automated accessibility checks do not replace a test with a screen reader; none was done. Only Chromium was tested.
- `pg` prints a deprecation warning caused by Prisma's own adapter. Harmless with pg 8; check it before moving to pg 9.
- A crash between saving a picture and updating the user leaves an unused file in `UPLOAD_DIR`.

## Not implemented (later phases)
3D, English and Arabic, HTTPS enforcement and frontend security headers.

After a context reset read this file, TASKS.md, DECISIONS.md and docs/ (docs/GOVERNANCE.md applies to every phase), then check the actual code.
