# API

Base `/api/v1`. JSON. Zod schemas in `packages/shared` validate requests and type responses.
Error body: `{ "error": { "code", "message", "fields?", "requestId" } }`. Never a stack or database detail.
Lists that grow use cursor pagination: `?cursor=&limit=` (max 50) → a named list plus `nextCursor`.
All mutations require an allowed `Origin` and, when a session exists, `X-CSRF-Token`.

Access: P public · S session at the named stage · F fully authenticated (2FA validated)

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | /health | P | Liveness only, no version or DB detail (implemented) |
| GET | /health/ready | P | 200 when the database answers, otherwise 503 (implemented) |
| POST | /auth/register | P | Always the same 202 response, whether or not the email exists |
| POST | /auth/verify-email | P | Token from the link + account password |
| POST | /auth/resend-verification | P | Generic 202 |
| POST | /auth/login | P | Password step → pending session, returns next stage |
| GET | /auth/session | P | Current stage + CSRF token |
| POST | /auth/2fa/setup | S: PENDING_2FA_SETUP | QR + manual key, never retrievable after activation |
| POST | /auth/2fa/verify | S: pending stages | Activate (returns recovery codes once) or complete login |
| POST | /auth/recovery | S: PENDING_2FA | Complete login with a recovery code |
| POST | /auth/logout | S: any | Revoke session |
| POST | /auth/password/forgot* | P | Generic 202 |
| POST | /auth/password/reset* | P | Reset, revoke sessions; 2FA still required |
| POST | /auth/password/change* | F | Requires current password + TOTP |
| POST | /auth/recovery-codes/regenerate* | F | Requires password + TOTP; shown once |
| GET, PATCH | /users/me | F | Own profile (`displayName` editable) |
| DELETE | /users/me* | F | Delete account; requires password + TOTP |
| POST, GET, DELETE | /users/me/avatar | F | Own picture. POST body: the image itself (JPEG, PNG or WebP, 2 MB), not multipart |
| GET | /years | F | The three years. Number 0, the documentation module, is not listed |
| GET | /years/:number/subjects | F | Subjects with topics |
| GET | /documents | F | Document register; no address without permission |
| GET | /subjects/:slug/lessons | F | Lessons of a subject |
| GET | /lessons?search= | F | Title search, paginated |
| GET | /lessons/:slug | F | Full lesson |
| PUT | /lessons/:slug/progress | F | Reading position |
| PUT, DELETE | /lessons/:slug/completion | F | Completion |
| PUT, DELETE | /lessons/:slug/bookmark | F | Bookmark |
| GET | /bookmarks | F | Own bookmarks |
| GET | /subjects/:slug/quizzes | F | Quizzes, without answers |
| POST | /quiz-attempts | F | Body `{ quizSlug }`. 201 new attempt, 200 the one already in progress. No correctness data |
| PUT | /quiz-attempts/:id/answers/:questionId | F, owner | Body `{ optionIds }`. In IMMEDIATE mode locks the answer and returns the correction |
| POST | /quiz-attempts/:id/submit | F, owner | Score; returns explanations |
| GET | /quiz-attempts, /quiz-attempts/:id | F, owner | History, detail |
| GET | /progress | F | Dashboard aggregates |

`*` = addition to the specification. Another user's resource returns 404, not 403.

All routes above are implemented. Request and response schemas: `packages/shared/src`.
Codes: 400 `VALIDATION_FAILED` `TOKEN_INVALID` · 401 `UNAUTHENTICATED` `INVALID_CREDENTIALS` `TOTP_INVALID` · 403 `TWO_FACTOR_REQUIRED` `EMAIL_NOT_VERIFIED` `CSRF_REJECTED` `FORBIDDEN` · 404 `NOT_FOUND` · 409 `CONFLICT` (answer locked or attempt already submitted) · 413 `PAYLOAD_TOO_LARGE` · 429 `RATE_LIMITED` with `Retry-After`.
Without a session, unknown `/api/v1` paths answer 401: access is denied by default.

## Deviations from the specified routes
`GET /lessons/:subjectId` and `GET /lessons/:lessonId` are the same route to Express and cannot coexist.
Lists are therefore nested under their parent; `/subjects/:yearId` and `/quizzes/:subjectId` change the same way for consistency.
