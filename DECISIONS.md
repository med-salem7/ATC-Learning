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
16. Rate limiting is one atomic SQL upsert, not a library. Attempts are counted before the work, so parallel requests cannot slip through.
17. Email verification requires the account password too: otherwise a stranger could register someone's address and gain a verified account when the owner clicks.
18. CSRF tokens are derived from the session token (HMAC), so `csrf_secret_hash` was dropped.
19. Emails that would reveal whether an account exists are sent after the response.
20. Tests inject a cheap Argon2id cost; the production cost is asserted by a unit test.
21. The common-password check strips decoration and substitutions ("P@ssw0rd!!!!") because plain lists rarely contain 12-character passwords.
22. Profile pictures move to Phase 3, with the rest of the user module.
23. Public addresses use slugs and year numbers, not UUIDs: readable, and stable when the database is rebuilt.
24. Pictures are sent as a raw request body, not multipart: no parser to maintain, and no client file name reaches the server.
25. One open attempt per quiz, enforced by a partial unique index. Starting again returns it, so questions cannot be redrawn by reloading.
26. Topics invented by the authors (10 subjects have none in the specification) are marked `PROPOSED` in the database and the API.
27. ICAO texts were read from the copies published by the Swiss civil aviation office. They are paraphrased and cited by paragraph, never stored in the repository.
28. Typeface B612, drawn for cockpit displays, served from our own origin (replaced, see 55). Lessons and subjects look like flight progress strips; yellow is reserved for "you are here" and "to be checked".
29. Routes are in French and hold the state worth sharing (year, search text). Emails depend on `/verification-email` and `/reinitialisation`.
30. A refused CSRF token means another tab changed the session, maybe to another student: the page reloads its data and asks to retry, and never repeats the request by itself.
31. Recovery codes stay in one component's memory. The full session is adopted only after the student confirms having saved them.
32. Browser tests use a third database (`_e2e_test`) and a test-only port for the inbox. Neither exists in the production code.
33. The owner's second brief is recorded in docs/GOVERNANCE.md. Where it proposes another subject list, the three-year outline stays until the owner decides. The access model (public or OACA students) is left open on purpose.
34. Airspace classes are shown as seven identical volumes in a row, not as stacked layers: ICAO ties no class to a height, and a stack would suggest one.
35. The radar screen view leaves out height; the relief view shows it. The same scenario then explains why two targets can overlap on the screen and still be separated.
36. `@react-three/drei` is not used: orbit, labels and rods take less code than its dependencies.
37. Software rendering counts as slow: the 2D version comes first, with a button for 3D.
38. The documentation module is "year" 0: same lessons, quizzes and progress, but outside the three years and their totals, so the specified outline is untouched.
39. French and English travel in one response and the page switches between them; the interface stays in French. English quiz texts follow the same rule as the French ones: no answer before it may be revealed.
40. The document register holds references, dates and permissions, never files. Its status is computed on each request, so a document grows old without anyone editing it.
41. The review log is a file checked with the content, not a screen: there is no administrator role yet, and Git already gives authors, dates and history.
42. Teaching charts are drawn from scratch, with Annex 4 symbols and fictional names. Texts of the four tools sit next to their code, where the compiler requires both languages.
43. Opening a session and changing a password take the same row lock. Checking the order of events in the code was not enough: a login could finish between two steps of a reset.
44. The page security headers live in one file, `infra/security-headers.json`. The browser tests run under them and fail on any violation; Phase 7 must serve the same file.
45. In production the server refuses to start without a proxy hop or with unencrypted email, instead of logging a warning nobody reads.
46. Private routes are tested from Express's own list, not from a list kept by hand.
47. Production is one server with Docker Compose. Enough for a free student platform, and one person can operate it. Caddy handles certificates without extra tools.
48. Backups are encrypted with a public key; the private key stays off the server, so a stolen server does not give away past backups. The application's own keys are saved separately.
49. A restore loads into a new database, then swaps names. A bad backup never destroys the running one.
50. The production site listens on IPv4 only: Docker hides the address of IPv6 visitors on such a network, which would merge them in the rate limits.
51. Videos are modelled and rendered with Blender from scripts kept in the repository (`media/blender`): no outside model, and a mistake found by a reviewer is corrected in the script. They add to the interactive 3D modules and replace none.
52. A video never starts alone and downloads nothing but its poster first. It has no sound, so its written steps carry all the information; they also work as buttons.
53. Videos, like the 3D code, are ordinary files of the web application: they carry no lesson text and open without an account by whoever knows the address. Lessons stay behind the full login.
54. The platform is called Tunatis (owner's choice, 26 December 2026). Technical names keep `atc-learning` (repository, database, Docker project, folders, backups): changing them would cut existing installations from their data.
55. New appearance: Barlow Semi Condensed for headings and Source Sans 3 for text, both from our own origin; a side menu for students; lists on white instead of navy frames. Yellow keeps its two meanings and also marks the main button on navy. The logo is a taxiway location sign with a T, not derived from any authority's emblem.
56. The picture of the public pages is a still of our own Blender approach scene (`media/blender/hero.py`). It is decorative: nothing is taught by it alone.
