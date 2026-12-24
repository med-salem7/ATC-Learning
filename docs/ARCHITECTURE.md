# Architecture (approved design; see PROJECT_STATUS.md for what is implemented)

Modular monolith in an npm-workspaces monorepo. One origin: the reverse proxy serves the SPA and forwards `/api`.

- `apps/frontend`: React SPA. `pages/` are the routes, `features/*` their queries and components, `components/` the shared parts. Pages behind the login are lazy-loaded; so is Three.js. `StageGate` sends each session stage to its page; it is navigation only, the API enforces access.
- `apps/backend`: Express. Each module = routes → service → Prisma. Ownership rules live in services only.
- `packages/shared`: Zod schemas and inferred types. No secrets, no server logic.
- `content/`: lessons, quizzes and document register as Markdown/YAML, validated by `npm run content:check` and loaded by an idempotent, transactional seed.
- `e2e/`: Playwright, against the compiled API with its own database. Only email, DNS and the breach service are replaced (`e2e/api-server.mjs`).

There is no admin role: content changes go through version control, which gives review and history.

## Internationalisation
UI strings via i18next; content rows keyed by locale. The API sends French and, where it exists, English together, so students switch without losing their place; CSS logical properties so Arabic RTL needs no redesign.

## 3D modules
`apps/frontend/src/three`. Procedural shapes only: no models or textures to download or license.
- `Viewport.tsx` is the frame of every module: loads the scene when it comes on screen, checks WebGL, offers a 2D version, views, play and pause. The facts are HTML next to the picture, so nothing depends on 3D.
- `Stage.tsx` is the canvas. It draws only when something changed. The wheel and vertical swipes keep scrolling the page.
- `playback.ts` is the clock shared by the scene, the 2D drawing and the text. It stops off screen, and does not start by itself when the system asks for less motion.
- Each module has a `model.ts` with plain functions (positions, forces, rules), tested against the lessons.

A lesson section shows a module with `3d=key`; the keys are in `packages/shared/src/catalogue.ts`. The home page uses the aerodrome scene, the only one outside the login.

## Documentation module
`apps/frontend/src/features/documentation`: NOTAM reader, AIRAC calendar, two fictional charts drawn as SVG. Plain 2D, shown with `tool=key`. AIRAC dates and document status are computed in `packages/shared`.

## Educational content rules
- Every lesson starts `DRAFT_UNREVIEWED` with a visible notice until a qualified person signs it off.
- Every regulatory figure needs a citation with document and edition; otherwise its section is flagged "à vérifier".
- ICAO and Tunisian provisions are labelled separately. ICAO text is paraphrased, not copied.
