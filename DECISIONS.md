# Decisions
Entries 1-10 approved with the Phase 0 plan. Later entries were made during implementation.

1. TypeScript 6.0.3, not 7.x: typescript-eslint 8.77.0 supports `<6.1.0`.
2. Prisma 7.10.1, not 8.x: `@prisma/client` 8.0.1 is not published; the 7.10.1 trio is consistent. Its CLI pulls in vulnerable `effect` and `mysql2`; npm overrides to 3.22.6 and 3.27.0 gave 0 audit findings in a scratch install.
3. Express 5 (native async error propagation).
4. Opaque server-side sessions, not JWT: immediate revocation is required.
5. Rate limits stored in PostgreSQL: survives restarts without adding Redis.
6. Content in version-controlled files, seeded; no admin UI.
7. `topics` table between subjects and lessons, for the bullet points of the curriculum.
8. Nested list routes, because two specified lesson routes collide (docs/API.md).
9. Password forgot/reset/change, recovery-code regeneration and account deletion added to scope.
10. ICAO edition is recorded per citation; nothing is described as "current" without a check.
11. Runtime grants are written in each migration, table by table; a new table is unreachable until granted. `auth_events` is append-only for the app.
12. Email case-insensitivity: stored lower-case, enforced by a CHECK constraint.
13. Prisma error messages are never logged (they can contain query arguments); only class and code are.
14. API errors carry stable codes; the frontend owns the translated text.
15. Playwright pinned to 1.63.0 to match the browser preinstalled in the cloud environment.
16. rate_limits table is deferred to Phase 2, where its library fixes the layout.
