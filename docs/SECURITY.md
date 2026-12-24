# Security design (approved design; see PROJECT_STATUS.md for what is implemented)

## Authentication flow
1. Register → user unverified; 24 h token emailed, only its SHA-256 stored.
2. The email link carries the token in the URL fragment; the page POSTs it with the account password (keeps it out of logs, defeats link scanners and pre-registration of someone else's address).
3. Login with a correct password: unverified → refused with a resend option; otherwise a pending session (10 min).
4. No TOTP yet → `PENDING_2FA_SETUP`: QR, six-digit check, 10 recovery codes displayed once.
5. TOTP active → `PENDING_2FA`: TOTP or recovery code.
6. Success → old session destroyed, new token, stage `FULL` (30 min idle, 12 h absolute).
Educational and user routers are mounted behind a single `requireFullAuth` guard; default is deny.

## Controls
| Threat | Control |
|---|---|
| Password theft | Argon2id (64 MiB, t=3, p=1; about 190 ms in the build container, tune on the host); 12+ chars; local common-password list + HIBP k-anonymity |
| Resource exhaustion | Cap on concurrent hashes, body limits, limits per IP and per email |
| Brute force | PostgreSQL-backed limits per IP and per account; fixed windows, no permanent lock; 5 TOTP failures end the pending session |
| Account enumeration | Generic register/resend/forgot responses; dummy hash on unknown login |
| Session theft/fixation | 256-bit random token, hash stored; `__Host-` cookie, HttpOnly, Secure, SameSite=Strict; rotation at each stage |
| CSRF | SameSite + mandatory Origin match + token derived from the session token by HMAC |
| TOTP secret leak | AES-256-GCM, user id as AAD, versioned key from env |
| TOTP replay | Atomic update accepting only a time step greater than the last used |
| Recovery-code reuse | 80+ bit codes, HMAC with separate key, atomic single use |
| IDOR | User id only from session; owner in every query's WHERE; A/B test suite |
| XSS | The seed refuses raw HTML, images and non-https links in Markdown; the frontend drops raw HTML again when rendering; strict CSP (`infra/security-headers.json`), under which every browser test runs; self-hosted fonts and assets |
| Malicious uploads | 2 MB limit, signature check, JPEG/PNG/WebP only, pixel limit, Sharp re-encode to WebP, random name, private directory outside the application, 20 uploads per hour |
| Data left in the browser | Session cookie unreadable by scripts; CSRF token and answers in memory only; logout reloads the page; a new login empties the cache; link tokens are removed from the address bar |
| Log leakage | Pino redaction, one filter for all errors, email addresses masked, request-body logging off, tested |
| Session surviving a password change | Logins and password changes lock the same row |
| Quiz leakage | One function decides what is revealed; options shuffled per attempt; tests check raw responses before submission |

## Rate limits
Defined in `apps/backend/src/services/rate-limiter.ts`. Per-IP limits are generous because a classroom may share one address.
Login: 10 per 15 min per account and IP, 50 per hour per account. Second factor: 5 per session, 20 failures per hour per user. New quiz attempts: 120 per hour per student.
Accepted trade-off: someone who knows an address can delay its password logins for up to an hour.

## Policies
- HIBP receives only 5 characters of a SHA-1 hash. If unreachable, the local list still applies and the event is logged.
- MX lookup: definite "no such domain / no mail" is refused; a DNS timeout is accepted, since the email itself must still be verified.
- Password reset never disables 2FA. Losing both authenticator and all recovery codes needs an operator command after identity verification (`operator:reset-2fa`). Until the student enrols again, the password alone is enough to enrol a device.
- Separate keys per environment; startup fails if any is missing or malformed. In production it also fails without https, without a proxy hop (`TRUST_PROXY_HOPS`) or with email that is not always encrypted.
