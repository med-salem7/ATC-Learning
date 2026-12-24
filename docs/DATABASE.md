# Database

PostgreSQL 16+, Prisma migrations. UUID primary keys, `timestamptz` timestamps, snake_case in SQL.
`UQ` = unique, `IX` = index, `FK→` = foreign key.

## Identity and security

| Table | Columns | Constraints |
|---|---|---|
| users | id, email, password_hash, email_verified, email_verified_at, totp_secret_encrypted (key id + IV + tag + ciphertext), totp_enabled, totp_last_used_step, display_name?, avatar_key?, locale, created_at, updated_at | UQ normalised email |
| sessions | id, token_hash, user_id, stage (`PENDING_2FA_SETUP`, `PENDING_2FA`, `FULL`), created_at, last_seen_at, expires_at, revoked_at? | UQ token_hash; IX (user_id), (expires_at); FK→users CASCADE |
| verification_tokens | id, user_id, purpose (`EMAIL_VERIFY`, `PASSWORD_RESET`), token_hash, expires_at, used_at? | UQ token_hash; IX (user_id, purpose); CASCADE |
| recovery_codes | id, user_id, code_hash, used_at? | UQ (user_id, code_hash); CASCADE |
| auth_events | id, user_id?, type, ip_hash?, created_at | IX (user_id, created_at); SET NULL. No secrets or tokens |
| rate_limits | key (keyed hash), points, expires_at | PK key; IX (expires_at) |

The specified `avatar_url` is stored as an internal `avatar_key`; the API returns a URL.

## Academic content (application role: SELECT only)

| Table | Columns | Constraints |
|---|---|---|
| years | id, number | UQ number; CHECK 0..3 (0: documentation module) |
| subjects | id, year_id, position, slug | UQ slug, (year_id, position) |
| topics | id, subject_id, position, slug, origin (`SPECIFIED`, `PROPOSED`) | UQ (subject_id, position), slug |
| lessons | id, topic_id, position, slug, estimated_minutes, review_status (`DRAFT_UNREVIEWED`, `EXPERT_REVIEWED`), reviewed_by?, reviewed_on?, published | UQ slug, (topic_id, position) |
| lesson_sections | id, lesson_id, locale, position, kind, title, body_markdown, requires_verification, visualization_key? | UQ (lesson_id, locale, position) |
| learning_resources | id, lesson_id, position, kind (`REFERENCE`, `FURTHER_READING`), citation, edition?, url?, scope (`ICAO`, `NATIONAL`, `OTHER`), verified_on?, document_id? | IX (lesson_id) |
| reference_documents | see `prisma/schema.prisma`: source, part, dates, revision, permission. No file | UQ key; CHECK: a verification date needs a revision, redistribution needs a permission reference |
| year/subject/topic/lesson_translations | parent id, locale, title, summary? | PK (parent id, locale) |

`lesson_sections.kind`: OBJECTIVES, INTRODUCTION, EXPLANATION, TERMINOLOGY, DIAGRAM, EXAMPLE, SUMMARY, REVISION_QUESTIONS.
Lesson title and references complete the ten elements required by the specification.

Content comes only from `npm run db:seed` (see CONTENT.md). Removed lessons and quizzes are unpublished, never deleted.
A subject, topic or lesson no longer in the files keeps a negative `position` and is hidden.

## Assessment

| Table | Columns | Constraints |
|---|---|---|
| quizzes | id, subject_id, slug, feedback_mode (`IMMEDIATE`, `AFTER_SUBMIT`), question_count, published | UQ slug; IX (subject_id) |
| quiz_questions | id, quiz_id, content_key, revision, content_hash, kind (`SINGLE`, `MULTIPLE`), requires_verification, active | UQ (content_key, revision) |
| quiz_options | id, question_id, position, is_correct | UQ (question_id, position) |
| quiz/question/option_translations | parent id, locale, text, explanation? (question) | PK (parent id, locale) |
| quiz_attempts | id, user_id, quiz_id, status (`IN_PROGRESS`, `SUBMITTED`), feedback_mode, score?, max_score, started_at, submitted_at? | IX (user_id, started_at), (quiz_id); partial UQ (user_id, quiz_id) while `IN_PROGRESS` |
| quiz_attempt_questions | id, attempt_id, question_id, position, option_order, answered_at?, is_correct? | UQ (attempt_id, question_id), (attempt_id, position) |
| quiz_answers | attempt_question_id, option_id | PK (attempt_question_id, option_id) |

Editing a question creates a new revision, so past attempts keep the wording that was answered.
Attempts reference content with RESTRICT; user deletion cascades to attempts.
Scoring: 1 point if the selected set exactly equals the correct set, otherwise 0.

## Student activity

| Table | Columns | Constraints |
|---|---|---|
| user_progress | user_id, lesson_id, last_section_position, percent_read, last_accessed_at | PK (user_id, lesson_id); IX (user_id, last_accessed_at); CHECK 0..100 |
| lesson_completions | user_id, lesson_id, completed_at | PK (user_id, lesson_id) |
| user_bookmarks | user_id, lesson_id, created_at | PK (user_id, lesson_id) |

Overall progress = completed published lessons / published lessons, computed by query.

## Transactions
Registration + token; verification (consume token + verify user); 2FA activation (enable + recovery codes + rotate session);
recovery-code use; password change/reset (update hash + revoke all sessions); attempt start; answering and submission (both lock the attempt row); replacing a picture; the whole content seed.

## Database roles
- `atc_migrator`: DDL, migrations and content seeding only.
- `atc_app`: DML on identity/activity/attempt tables, SELECT on content tables, no DDL.
