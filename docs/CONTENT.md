# Content

`content/fr/structure.yaml` holds years, subjects and topics. `lessons/*.md` and `quizzes/*.yaml` hold the rest; the file name is the public address.
Workflow: edit → `npm run content:check` → commit → `npm run db:seed` on the server.

## Lessons
YAML header (topic, title, minutes, resources), then sections headed `## [KIND] Title`. Add `verify` after the kind (`## [EXPLANATION verify] …`) when a figure or rule still has to be confirmed.
Add `3d=key` to show an interactive module under the section. **Its texts are in the interface file `fr.json`, under `viz`: the expert must review them with the lesson.**
Required kinds: OBJECTIVES, INTRODUCTION, EXPLANATION, TERMINOLOGY, EXAMPLE, SUMMARY, REVISION_QUESTIONS, and at least one resource. Raw HTML, images and non-https links are refused.

## Sources
- Give `edition` and `verifiedOn` only when that text was actually opened. A source nobody read says « non consulté ».
- Paraphrase ICAO texts; do not copy them.
- National rules go under `scope: NATIONAL`. No Tunisian source has been read so far.

## Expert review
Every lesson is a draft until a qualified person signs it by adding this to the header:

```yaml
review: { by: 'Name, qualification', on: '2027-01-15' }
```

The reviewer also removes `verify` from the sections (and `verify: true` from the quiz questions) that are confirmed.
**When a reviewed lesson changes, remove `review` until it is checked again.** Nothing enforces this automatically.

## Quizzes
`draw` is the number of questions per attempt. Several `correct` entries make a multiple-answer question. Keep each `key`: changing the text creates a new revision and past attempts keep the old one.
