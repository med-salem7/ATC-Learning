# Project status
- Phase: 7 done; all planned phases are done. Report: docs/FINAL_REPORT.md. Next: owner decisions, expert review.
- Repository: med-salem7/ATC-Learning (private), default branch `main`.

## Implemented
- Phase 1: monorepo, API and React shells, PostgreSQL roles, configuration, logging, errors, validation.
- Phase 2 (API only): the five authentication states, recovery codes, sessions, CSRF, rate limits, password change and reset,
  account deletion, own profile, hourly purge, operator 2FA reset.
- Phase 3 (API only): catalogue, search, reading progress, completion, bookmarks, quizzes with history, dashboard figures, profile pictures, content seed.
- Phase 4: all pages in French, for desktop and mobile: registration, email confirmation, 2FA setup, login, recovery codes, password reset, dashboard,
  subjects, title search, lessons with saved reading position, bookmarks, quizzes in both feedback modes, history, account.
- Phase 5: 3D aerodrome on the home page; airspace classes, aerodrome, tower exercise, four forces, radar (en route, final approach) and flight phases in seven lessons. Each has a 2D version.

- Documentation module (`/documentation-tunisienne`): GEN, ENR, AD, NOTAM, AIRAC, AMDT/SUP/AIC. Lessons and quizzes in French and English with Arabic terms,
  NOTAM reader, AIRAC calendar, two fictional charts, document register with status, review log.
- Phase 6: audit of the whole application, 12 defects fixed, report in docs/SECURITY_AUDIT.md.
- Phase 7: production stack (`infra/production`), encrypted backup, restore, outside check, docs/DEPLOYMENT.md, final report.

## Content
- 24 subjects as specified, 62 topics. 62 lessons, one or more per topic, and 24 quizzes (148 questions): every subject has at least one. The 34 lessons added after Phase 7 are in French only and have no questions of their own yet.
- Documentation module: 10 lessons and 6 quizzes (37 questions), all in both languages. 14 registered documents: 3 ICAO texts and 2 Tunisian public websites read, 9 never read.
- **The Tunisian AIP has not been read.** OACA's AIS website asks for an account to open the AIP, supplements, AIC and AIRAC dates; none was created. The module gives no Tunisian frequency, limit, route or runway.
  Read on 24 December 2026: public pages of the OACA AIS (publisher, NOTAM office, nine aerodromes with an AIS office, three 2022 publications) and of the Ministry of Transport.
- `www.aviation.tn` and `www.ais.oaca.nat.tn` did not answer. `www.oaca.nat.tn` sends an incomplete certificate chain; it was read with the missing Sectigo certificate, verified against a trusted root.
- Arabic terms and explanations were not reviewed by an Arabic-speaking specialist. NOTAM Q codes were not checked in Doc 8400.
- 20 topics are proposals, because the specification names none for their subjects.
- **No lesson has been reviewed by a qualified person.** ICAO figures were read in the editions cited; Tunisian rules were not read.
- Known gaps: Doc 4444 Amendment 14, Annex 2 Amendment 49, PANS-MET has not been read. PANS-AIM was read for the documentation module only.

## Verified after the new appearance and name (Tunatis)
- Backend tests 202/202, frontend 50/50, Playwright 94/94 (in two parts; the home page test now scrolls to the 3D scene, which moved down, and was run again); build, typecheck and lint pass; `npm audit`: 0. These include the accessibility and width checks of every page.
- Main pages looked at in Chromium, on desktop and phone sizes. Not seen in other browsers.

## Verified after Phase 7
- Backend tests 202/202, frontend 50/50, Playwright 94/94 (47 tests, on desktop and mobile sizes, in two parts); build, typecheck, lint and content check pass; `npm audit`: 0.
- The first browser run failed on empty table headings in four new lessons; they were corrected.
- The worked examples of the new lessons were recalculated by script.
- Five videos, 10 to 14 seconds and 0.3 to 1.1 MB each. Every clip was looked at and compared with the ICAO texts cited in its lesson; the approach clip was rendered twice because its red PAPI lights looked almost white. No expert has reviewed them.
- The production stack was not run again: the videos add `media-src 'self'` to the shared security headers, tested with the preview server only.
- `npm run local` was run on Linux (Node.js 22 and 26) from a fresh clone: install, sign-up, email, 2FA, a video, stop and restart. The email domain lookup was simulated, as the test machine has no DNS. On Windows, starting it did not work yet at the first attempts (reserved port, then an API that did not answer); corrected, result there not yet known.

## Verified in Phase 7
- The production stack ran with Docker on `localhost`: installation from nothing, student journey, backup, restore, redeployment, restart after a crash. Details and limits: docs/FINAL_REPORT.md.
- All test suites run again: 202, 49 and 84 pass.

## Verified in Phase 6
- Backend tests 202/202, frontend 49/49, Playwright 84/84 (42 tests, on desktop and mobile sizes; run in two parts), all under the production security headers; build, typecheck, lint pass; `npm audit`: 0.
- The new tests for 11 of the 12 defects fail on the previous code. The twelfth, a timing difference, was not measured.
- The audit was not independent. No load test, no penetration test.

## Verified with the documentation module
- Backend tests 187/187, frontend 49/49, Playwright 82/82 (41 tests, on desktop and mobile sizes; last runs in two parts); build, typecheck, lint pass; `npm audit`: 0.
- Two tests proven by breaking the code on purpose: hidden address of a document without permission, chart item brought into view on a phone.

## Verified in Phase 5
- Backend tests 160/160, frontend 35/35, Playwright 68/68 (34 tests, on desktop and mobile sizes); build, typecheck, lint pass; `npm audit`: 0.
- Every page and 3D module passes axe without a violation; every page fits the screen at both sizes.
- 3D models are tested against the lessons: service table by class, worked separation example, load factor in a turn, runway rule.
- Without WebGL the lesson keeps its drawing, texts and controls, and the 3D library is not downloaded. Closing a scene releases its graphics context (test proven by breaking it on purpose).
- Compressed sizes: 156 kB of JavaScript for the first page, then 249 kB for the 3D library when a scene comes on screen.

## Not verified (impossible from the build environment)
- Live MX lookups, delivery through a real email provider.
- `infra/docker-compose.dev.yml` was never run. No public domain or certificate was tried.
- Tunisian national provisions, official syllabus.

## Known limits
- Automated accessibility checks do not replace a test with a screen reader; none was done. Only Chromium was tested.
- 3D was tested with Chromium's software renderer only: speed on real phones and graphics cards is unknown.
- `@react-three/fiber` prints a deprecation notice about `THREE.Clock`. Harmless with three 0.188.
- `pg` prints a deprecation warning caused by Prisma's own adapter. Harmless with pg 8; check it before moving to pg 9.
- A crash of the server between saving a picture and updating the user leaves an unused file in `UPLOAD_DIR`.

## Not implemented (later phases)
English and Arabic interface, English versions of the 28 other lessons, upload of authorised documents.

After a context reset read this file, TASKS.md, DECISIONS.md and docs/ (docs/GOVERNANCE.md applies to every phase), then check the actual code.
