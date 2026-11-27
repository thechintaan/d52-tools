# d52-tools — rules for every session

This repo holds all D52 side tools: one shared design system and kit, many small tools.

## Read first
- `docs/DECISIONS.md` — frozen decisions. Do not re-open them inside tool work.
- `docs/TOOL-UI-SYSTEM.md` — the design spec (tokens, components, behaviour, acceptance checklist).
- `docs/PLAN.md` — phases and current scope.

## Working rules
1. One tool per session / branch. Never edit two apps in one PR.
2. Never change `packages/*` inside a tool PR. A kit change is its own PR with a reason.
3. No hard-coded colours, sizes or fonts in apps. Tokens only.
4. Migration PRs add no features. Ideas go to `docs/PARKING-LOT.md`.
5. Every UI PR includes before/after screenshots: Ink + Paper, desktop + mobile.
6. A tool is done only when the acceptance checklist in `TOOL-UI-SYSTEM.md` §6 passes.
7. No accounts, no server state. Data lives in project files and IndexedDB.
8. If a decision seems wrong, say so and propose an edit to `DECISIONS.md` — don't work around it.
