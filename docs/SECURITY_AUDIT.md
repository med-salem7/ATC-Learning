# Security audit, Phase 6 (24 December 2026)

Scope: all backend code handling accounts, sessions, uploads, students' records and logs; the browser code handling tokens, links and Markdown; configuration, dependencies and Git history.
Method: code reading, hostile requests against the running application, automated tests.
**Done by the author of the code, not by an independent auditor.** An outside review is recommended before a public launch.

## Defects found and fixed
Each has a test that fails on the previous code, except number 9.

| # | Severity | Defect | Fix |
|---|---|---|---|
| 1 | High | A login finishing with a recovery code during a password reset kept its session (7 of 9 attempts). By reading, a password-only login had the same weakness | Opening a session and changing the password now lock the same row |
| 2 | High | A password change started before a reset could overwrite the password chosen in the reset | The change is refused if the password it checked is no longer current |
| 3 | High | The HTTP logger replaced the log filter for unexpected request errors, so database messages could reach the logs | One filter for every error |
| 4 | Medium | A refused email wrote the student's address to the logs | Addresses are masked; extra properties of errors are dropped |
| 5 | Medium | The frontend security policy was described but neither served nor tested | `infra/security-headers.json`, used by every browser test |
| 6 | Medium | Production accepted email without mandatory TLS, although links in emails give access to accounts | Startup refuses it |
| 7 | Medium | Production accepted a configuration in which all students share the proxy's address and its rate limits | Startup refuses `TRUST_PROXY_HOPS=0` |
| 8 | Low | A null character in the lesson search caused an error 500 | Control characters are replaced |
| 9 | Low | A failed login wrote to the journal before answering, only for known addresses: a small timing difference | Written after the response. Not measured |
| 10 | Low | A picture uploaded while the account was being deleted stayed on disk | The file is removed |
| 11 | Low | A script could start quizzes without limit and fill the database | 120 new attempts per hour and student |
| 12 | Low | Failed password checks on sensitive changes were not journaled | `REAUTHENTICATION_FAILED` |

## Requirements checked
| Requirement | Evidence |
|---|---|
| User A against user B | `isolation.test.ts`: profile, changes, progress, bookmarks, quiz history, altered ids, no session |
| No access without a session or with unfinished 2FA | `security.test.ts` reads the list of routes from Express and tries each private one with no, invented, ended, not-enrolled and unconfirmed sessions |
| CSRF | Same list: every mutation without the token, and from another site |
| Uploads | `avatar.test.ts`: signatures, size, pixel bombs, metadata, names, location |
| Sensitive data | Quiz answers before submission, profile fields, logs of a full journey, error messages |
| Database | Runtime role cannot change the schema, the content or the journal |
| Injected scripts | Inline script, event handler and foreign request blocked in the browser |
| Production mode | Compiled server started with production settings: unknown paths give 404 or 401, errors show no internals, no debug endpoint |
| Dependencies | `npm audit` for the whole project, the backend and the frontend: 0 vulnerabilities |
| Secrets | No key or real password in the Git history or in the built frontend; only test values |

## Accepted or open
- Someone who knows an address can delay its password logins for up to an hour (see SECURITY.md).
- The security journal has no retention period. The runtime account cannot delete it, on purpose. The period depends on data-protection obligations (INPDP): owner's decision.
- The operator command that resets 2FA does not notify the student by email.
- The signatures of npm packages were not verified: the service needed is blocked in the build environment. Checksums in `package-lock.json` are enforced.
- For Phase 7: the proxy must redirect http to https, send `infra/security-headers.json`, and limit connections. If the database is on another machine, its connection needs TLS.
- Not done: independent penetration test, load test, review of a real server.
