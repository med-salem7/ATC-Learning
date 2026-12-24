# Security design (approved design; see PROJECT_STATUS.md for what is implemented)

## Authentication flow
1. Register → user unverified; 24 h token emailed, only its SHA-256 stored.
2. The email link carries the token in the URL fragment; the page POSTs it on a click (keeps it out of logs, defeats link scanners).
3. Login with a correct password: unverified → refused with a resend option; otherwise a pending session (10 min).
4. No TOTP yet → `PENDING_2FA_SETUP`: QR, six-digit check, 10 recovery codes displayed once.
5. TOTP active → `PENDING_2FA`: TOTP or recovery code.
6. Success → old session destroyed, new token, stage `FULL` (30 min idle, 12 h absolute).
Educational and user routers are mounted behind a single `requireFullAuth` guard; default is deny.

## Controls
| Threat | Control |
|---|---|
| Password theft | Argon2id (start 64 MiB, t=3, p=1, tuned on the host); 12+ chars; local common-password list + HIBP k-anonymity |
| Resource exhaustion | Cap on concurrent hashes, body limits, limits per IP and per email |
| Brute force | PostgreSQL-backed limits per IP and per account; progressive delay, no permanent lock; 5 TOTP failures end the pending session |
| Account enumeration | Generic register/resend/forgot responses; dummy hash on unknown login |
| Session theft/fixation | 256-bit random token, hash stored; `__Host-` cookie, HttpOnly, Secure, SameSite=Strict; rotation at each stage |
| CSRF | SameSite + Origin check + session-bound token |
| TOTP secret leak | AES-256-GCM, user id as AAD, versioned key from env |
| TOTP replay | Atomic update accepting only a time step greater than the last used |
| Recovery-code reuse | 80+ bit codes, HMAC with separate key, atomic single use |
| IDOR | User id only from session; owner in every query's WHERE; A/B test suite |
| XSS | Markdown → sanitised allow-list; CSP without unsafe-inline/eval scripts; self-hosted fonts and assets |
| Malicious uploads | 2 MB limit, signature check, JPEG/PNG/WebP only, pixel limit, Sharp re-encode to WebP, random name, private directory |
| Log leakage | Pino redaction, request-body logging off, tested |
| Quiz leakage | Separate response schemas; test that no correctness field precedes submission |

## Policies
- HIBP receives only 5 characters of a SHA-1 hash. If unreachable, the local list still applies and the event is logged.
- MX lookup: definite "no such domain / no mail" is refused; a DNS timeout is accepted, since the email itself must still be verified.
- Password reset never disables 2FA. Losing both authenticator and all recovery codes needs an operator command after identity verification.
- Separate keys per environment; startup fails if any is missing or malformed.
