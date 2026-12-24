# Architecture (approved design; see PROJECT_STATUS.md for what is implemented)

Modular monolith in an npm-workspaces monorepo. One origin: the reverse proxy serves the SPA and forwards `/api`.

- `apps/frontend`: React SPA. `pages/` are the routes, `features/*` their queries and components, `components/` the shared parts. Pages behind the login are lazy-loaded; `three/*` (Phase 5) will be too. `StageGate` sends each session stage to its page; it is navigation only, the API enforces access.
- `apps/backend`: Express. Each module = routes → service → Prisma. Ownership rules live in services only.
- `packages/shared`: Zod schemas and inferred types. No secrets, no server logic.
- `content/fr/`: lessons and quizzes as reviewed Markdown/YAML, validated by `npm run content:check` and loaded by an idempotent, transactional seed.
- `e2e/`: Playwright, against the compiled API with its own database. Only email, DNS and the breach service are replaced (`e2e/api-server.mjs`).

There is no admin role: content changes go through version control, which gives review and history.

## Internationalisation
UI strings via i18next; content rows keyed by locale; CSS logical properties so Arabic RTL needs no redesign.

## 3D modules
Procedural geometry, no external models. `VisualizationFrame` handles lazy loading, WebGL detection, SVG/text fallback,
reduced motion, paused rendering off screen, disposal and the "educational simplification" notice.
Modules: hero, airspace A–G, aerodrome, four forces, radar, flight phases, control tower.
The hero is the only one outside the authenticated area.

## Educational content rules
- Every lesson starts `DRAFT_UNREVIEWED` with a visible notice until a qualified person signs it off.
- Every regulatory figure needs a citation with document and edition; otherwise its section is flagged "à vérifier".
- ICAO and Tunisian provisions are labelled separately. ICAO text is paraphrased, not copied.
