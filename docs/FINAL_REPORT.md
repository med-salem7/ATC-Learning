# Final verification report (24 December 2026)

Phases 0 to 7 are done. The software can be installed for a trial. **It is not ready for public launch**: no lesson has been reviewed by a qualified person, and the decisions listed in [DEPLOYMENT.md](DEPLOYMENT.md) are open.

## Deliverables
| Requested | Where |
|---|---|
| Frontend, backend, shared code | `apps/frontend`, `apps/backend`, `packages/shared` |
| Database schema and migrations | `apps/backend/prisma`, [DATABASE.md](DATABASE.md) |
| Academic structure, lessons, quizzes | `content/`: 24 subjects and the documentation module, 38 lessons, 30 quizzes, 185 questions |
| Authentication and security | [SECURITY.md](SECURITY.md) |
| Learning, quizzes, progress, 3D modules | In the application; [ARCHITECTURE.md](ARCHITECTURE.md), [API.md](API.md) |
| Automated tests | `apps/*/test`, `e2e/` |
| `.env.example` | `apps/backend/` for development, `infra/production/` for production |
| Installation and local development | [README](../README.md) |
| Deployment, backup and recovery | [DEPLOYMENT.md](DEPLOYMENT.md), `infra/production/` |
| Security audit | [SECURITY_AUDIT.md](SECURITY_AUDIT.md) |
| Risks and limitations | Below |

## Checks run in Phase 7
| Check | Result |
|---|---|
| Backend tests | 202 of 202 |
| Frontend tests | 49 of 49 |
| Browser tests, desktop and mobile sizes, in two parts | 84 of 84 |
| Build, types, lint, content validation | Pass |
| `npm audit` | 0 vulnerabilities |

In the first run lint failed on a new script, and the backend and browser tests could not start because the local test database had stopped. The table shows the run after the script was corrected and the database restarted.

The production setup was built and started with Docker in the development environment, with `localhost` as its domain, a local certificate and a simulated mail server:

| Subject | Result |
|---|---|
| Installation on empty volumes | Roles, migrations, lessons, API and web server started; a second deployment found nothing to migrate |
| https | http redirects; session cookie `Secure`, `HttpOnly`, `SameSite=Strict` |
| Security headers | Served by the web server; the home, login and a lesson address opened in Chromium without an error |
| Least privilege | API account refused: create or drop tables, change lessons, delete the journal, create a database. The API does not hold the other database passwords. The web server cannot reach the database |
| Containers | API runs as an ordinary user, API and web server on read-only disks; the API was healthy again 12 seconds after being killed |
| Student journey, through the API | Registration, link from the email, 2FA, name, picture, completed lesson |
| Forged client address | Counted as one client by the rate limits |
| Backup and recovery | After later changes, a restore returned name, picture, lesson, authenticator and recovery codes; earlier sessions stayed closed. With a wrong key the script stopped before touching the site |
| `check.sh` | 10 of 10 on the running site; reports failures when the API is stopped |

## Not verified
- A real server and domain, a public certificate, delivery by a real email provider.
- Load, speed on real phones, Firefox, Safari, screen readers.
- Restore on a second server, a deployment that adds a migration, changing passwords or keys in production, the cron line, deletion of old backups.
- In production the 2FA reset command was only run for an unknown address. The reset itself is covered by an integration test.
- Independent security review.

## Remaining risks
1. **Content accuracy.** Everything is a draft. 34 topics have no lesson. The Tunisian AIP was not read; no Tunisian frequency, airspace limit, route or runway is given.
2. **Legal and institutional.** Access model and data protection are undecided, and two briefs from the owner arrived incomplete. The platform has no affiliation with OACA or the École and claims none.
3. **One server.** A failure stops the site until it is repaired or restored; changes since the last backup are lost.
4. **Keys.** Losing `TOTP_ENCRYPTION_KEYS` locks every student out.
5. **Upkeep.** Dependencies, base images and lessons need regular updates; ICAO documents change.
