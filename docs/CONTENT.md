# Content

| File in `content/` | Holds |
|---|---|
| `fr/structure.yaml` | Years, subjects and topics. Year 0 is the documentation module, outside the three years |
| `fr/lessons/*.md`, `fr/quizzes/*.yaml` | Lessons and quizzes; the file name is the public address |
| `en/lessons/*.md` | English version of the lesson with the same file name (optional) |
| `documents.yaml` | Register of the publications behind the lessons |
| `reviews.yaml` | What reviewers reported. Never shown to students |

Workflow: edit → `npm run content:check` → commit → `npm run db:seed` on the server.

## Lessons
YAML header (topic, title, minutes, resources), then sections headed `## [KIND] Title`. Add `verify` after the kind (`## [EXPLANATION verify] …`) when a figure or rule still has to be confirmed.
Add `3d=key` to show an interactive module under the section. **Its texts are in the interface file `fr.json`, under `viz`: the expert must review them with the lesson.**
`3d=video-…` shows a clip made in Blender (`circuit`, `holding`, `vertical`, `wake`, `approach`): same rule, texts under `viz.video`. How to make them: [media/blender](../media/blender/README.md).
`tool=key` shows a documentation tool (`notam`, `airac`, `chart-en-route`, `chart-aerodrome`). Their texts, in both languages, are in `apps/frontend/src/features/documentation`: review them too.
Required kinds: OBJECTIVES, INTRODUCTION, EXPLANATION, TERMINOLOGY, EXAMPLE, SUMMARY, REVISION_QUESTIONS, and at least one resource. Raw HTML, images and non-https links are refused.

## English and Arabic
- English lesson: header with `title` only, then the same sections in the same order, with the same kinds and options. The check refuses a mismatch.
- Quiz question: add `en` with `text`, `correct`, `wrong` and `explanation`, answers in the French order.
- Arabic: terms and a short explanation in the terminology section. A paragraph or table cell that starts in Arabic is displayed from right to left.

## Document register
Cite a registered document in a lesson with `- { document: key, detail: '§ 6.2' }`. Per document: `title`, `source`, `scope`, `part`, `publishedOn`, `revision`, `effectiveOn` (an AIRAC date), `followsAirac`, `verifiedOn`, `withdrawnOn`, `url`, `permission`, `permissionReference`.
- `verifiedOn` needs `revision`: write them only when that text was opened.
- The status is computed each day: Non vérifié, Texte consulté, À revérifier (`followsAirac` and an AIRAC date has passed since), Périmé (`withdrawnOn` reached).
- `permission`: `UNKNOWN` (default, no address shown), `LINK` (link to the publisher), `REDISTRIBUTE` (needs `permissionReference`, the written permission).
- No file is stored. Uploading authorised documents is a later step: it needs an administrator role and the permissions first.
- Never add a Tunisian frequency, limit, route, runway or coordinate without the registered document it was read in.

## Sources
- Give `edition` and `verifiedOn` only when that text was actually opened. A source nobody read says « non consulté ».
- Paraphrase ICAO texts; do not copy them.
- National rules go under `scope: NATIONAL`. So far only public pages of the OACA AIS and of the Ministry of Transport have been read; never the AIP itself.

## Expert review
Every lesson is a draft until a qualified person signs it by adding this to the header:

```yaml
review: { by: 'Name, qualification', on: '2027-01-15' }
```

The reviewer also removes `verify` from the sections (and `verify: true` from the quiz questions) that are confirmed.
**When a reviewed lesson changes, remove `review` until it is checked again.** Nothing enforces this automatically.

### Review log
One entry per remark in `reviews.yaml`:

```yaml
- lesson: le-cycle-airac
  on: '2027-01-15'
  by: 'Name, qualification'
  kind: COMPARISON # or ERROR, SUGGESTION, VALIDATION
  comment: What was found
  comparedWith: Title of the course or document
  authorization: How it was obtained
  resolvedOn: '2027-01-20'
  resolution: What was changed
```

A comparison must say how the material was obtained. A lesson cannot be signed while an `ERROR` is open. Git keeps the history of every change.

## Quizzes
`draw` is the number of questions per attempt. Several `correct` entries make a multiple-answer question. Keep each `key`: changing the text creates a new revision and past attempts keep the old one.
