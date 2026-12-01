# D52 Tools — Refactor Plan

> Goal: every side tool shares one visual language (D52.studio), one experience (open → explore → create → save, no accounts, local files only), and one codebase. Free version is open source.
>
> This plan exists to stop loops. If a question is answered in `DECISIONS.md`, it is not re-opened inside a tool's work.

---

## 1. Why the past work looped (and the fix for each)

| Cause | Fix |
|---|---|
| Each tool built in a different medium (Claude Design export, vanilla JS, Next, Vite) | One monorepo, one stack, one kit |
| Design decisions lived in chat and got lost | `DECISIONS.md` + `TOOL-UI-SYSTEM.md` in the repo; every AI session reads them via `CLAUDE.md` |
| "Done" was a feeling | A written acceptance checklist + screenshot tests per tool |
| Restyling and refactoring happened inside feature work | Kit changes and tool changes are always separate PRs |
| Several tools in flight at once | Exactly one tool migrating at a time |
| New ideas crept into migrations | Migration = same features, new shell. Ideas go to `PARKING-LOT.md` |

---

## 2. Decisions to freeze (Phase 0)

Each gets one line in `DECISIONS.md` with a date. Changing one later is a deliberate version bump, never a side effect.

| # | Decision | Proposed |
|---|---|---|
| D1 | Visual language | D52.studio Framer project (Ink / Paper / Signal, Inter + JetBrains Mono, square corners) — see `TOOL-UI-SYSTEM.md` |
| D2 | Token source of truth | `packages/tokens/tokens.json` in the repo. Framer values ported once; after that the repo wins and Framer mirrors it |
| D3 | Stack | Vite + React + TypeScript, Tailwind v4, shadcn/ui (owned, restyled), pnpm + Turborepo |
| D4 | Data model | No accounts, no server. Project file (open/save) + IndexedDB autosave + undo |
| D5 | AI features | Bring-your-own API key, stored locally, called from the browser |
| D6 | Hosting | Subdomain per tool: `mosaic.` / `bricks.` / `memo.d52.studio` |
| D7 | License | AGPL-3.0 |
| D8 | Scope of v1 | Tool list below; everything else is explicitly out |

### Tool scope (D8)

| Tool | From repo(s) | Shell | Effort | Notes |
|---|---|---|---|---|
| **Mosaic** | brick-mosaic-studio + lego-mosaic-maker | Generator | M | Image or live camera → true-colour brick mosaic. Size (shape + bricks), Frame (tiles/bricks/classic, colours, thickness, mat), Look (studs, grid, 3D tilt). Download PNG/JPEG/SVG with or without frame. Locked by prototype (D11). **Pilot A** |
| **Bricks** | Brick-Studio | Editor | L | Build with LEGO tiles (place, rotate, group). Has a characterization test suite (`INTENDED.md`, `TEST-TRIAGE.md`) — port it to guard behaviour. **Pilot B** |
| **Pookie Memo** | pookie-memo | Extension | M | Chrome MV3: new-tab memory wall + side-panel clipper. Already local-only (IndexedDB). Absorbs OneStamp's stamp ideas |
| EstimateOS | EstimateOs + estimateos-builder | Workspace | L | Later. Move off Postgres |
| Heuristic Review | heuristic-tool + heuristic-codex | Workspace | M | Later. BYO key |
| — | reflect, RFMS, Tracker, Stamp-App, ds-eval, usability-report-card, skills repos | — | — | Out of v1 |

### Shells this needs
- **Generator** — controls left, live output right (Mosaic).
- **Editor** — same chrome, but the canvas is directly manipulated: tool palette, selection, inspector in the sidebar (Bricks).
- **Extension** — the same tokens and components inside a Chrome new tab and side panel; no sidebar shell, a wall layout instead (Pookie Memo). Built from `packages/ui` + `packages/tokens` only.
- **Workspace** — deferred until EstimateOS.

---

## 3. Architecture

```
d52-tools/                      one repo, AGPL-3.0
├─ CLAUDE.md                    rules every AI session follows (points to docs/)
├─ docs/
│  ├─ PLAN.md                   this file
│  ├─ DECISIONS.md              frozen decisions, dated
│  ├─ TOOL-UI-SYSTEM.md         the design spec (v2, D52)
│  └─ PARKING-LOT.md            ideas that are not now
├─ packages/
│  ├─ tokens/                   tokens.json → tokens.css (CSS vars) + Tailwind theme
│  ├─ ui/                       shadcn components restyled + D52 primitives
│  │                            (TickRuler, SpecRow, MetaStrip, Seam, Stamp)
│  └─ kit/                      the experience layer
│     ├─ shells/                GeneratorShell, WorkspaceShell
│     ├─ project/               open/save project file, IndexedDB autosave, undo/redo
│     ├─ export/                ExportBar, format registry
│     ├─ prefs/                 theme, last export format
│     └─ keys/                  hotkeys, BYO API key store
└─ apps/
   ├─ hub/                      tools index (Roster index from the site)
   ├─ brick-mosaic/
   ├─ brick-studio/
   ├─ pookie-memo/              (Chrome extension build)
   └─ …
```

### A tool is a config, not an app

```ts
export default defineTool({
  id: "brick-studio",
  number: "02",
  name: "Bricks",
  description: "Turn any image into a brick mosaic.",
  shell: "generator",
  file: { extension: ".brick", version: 1, migrate },   // project file
  defaults, presets,
  cards: [SizeCard, PaletteCard, GridCard],             // controls
  render: BrickCanvas,                                   // the output
  exports: [png, svg, partsListCsv],
})
```

The kit owns: layout, theme, persistence, undo, file open/save, export bar, hotkeys, empty states, mobile layout.
The tool owns: its controls, its renderer, its export formats. Nothing else.

### Project file contract (every tool)

```json
{ "tool": "brick-studio", "version": 1, "savedAt": "…", "state": { … }, "assets": { "img1": "data:…" } }
```

- Open: File System Access API, fallback `<input type=file>`; drag-and-drop onto canvas.
- Save: overwrite the opened file where supported, otherwise download.
- Autosave: IndexedDB, restored on reload. "Reset to defaults" always available.
- `version` + `migrate()` so old files keep opening.

---

## 4. Phases (each has an exit gate — no gate, no next phase)

### Phase 0 — Freeze (1–2 days)
- Write `DECISIONS.md` (D1–D8), `TOOL-UI-SYSTEM.md` v2.
- **UI gate:** static mock of the generator screen, Ink + Paper. Approved 2026-11-30 (D10).
- **UX gate (approved 2026-11-30, D11):** clickable prototype running the six shared journeys — first open, own image, explore (undo/redo/reset/custom palette), save + reopen + autosave, export + copy, mobile. You walk it on a laptop and a phone. Approval locks behaviour (D11); it becomes the reference for `packages/kit`.

### Phase 1 — Foundation (~1 week)
- Monorepo, tokens, `ui`, `kit`, hub, CI (typecheck, lint, Playwright screenshots).
- `CLAUDE.md` with the working rules (section 5).
- A "kitchen sink" demo tool using every component.
- **Gate:** kitchen sink passes the acceptance checklist in both themes and on mobile.

### Phase 1.5 — Design System page (after Phase 2) — built
- `apps/ds` at `/ds/`: a living D52 design-system reference (tokens, type, every kit component and state, the patterns and objects the tools use, both themes). Internal; linked only from the tools index. The Kit Demo stays in the repo for the visual tests but is no longer deployed.

### Phase 2 — Pilot A: Mosaic (generator)
- Proves: image input, heavy canvas, project file with assets, IndexedDB.
- **Gate:** checklist passes. Short retro → kit changes allowed here, in their own PRs.

### Phase 3 — Pilot B: Bricks (editor)
- Proves: direct-manipulation canvas, tool palette, inspector, undo on a real document.
- Port the existing characterization tests first, then migrate; tests must stay green.
- **Gate:** checklist passes. **Kit is tagged v1.0 and frozen.** From here kit changes need a reason written in `DECISIONS.md`.

### Phase 4 — Rollout, one tool at a time
Per tool, always the same 6 steps:
1. Inventory current controls and features (written list).
2. Map to cards / renderer / exports / file format.
3. Migrate (no new features).
4. Pass checklist + screenshots.
5. Ship at `<tool>.d52.studio` (Pookie Memo: Chrome Web Store, landing page at `memo.d52.studio`).
6. Archive old repo with a README pointing to the new home.

### Phase 5 — Open-source launch
- README, CONTRIBUTING, "build your own tool" guide (it's just `defineTool`), license, hub page live.

---

## 5. Working rules (go into `CLAUDE.md`)

1. Read `docs/DECISIONS.md` and `docs/TOOL-UI-SYSTEM.md` before any UI work.
2. One tool per session / branch. Never edit two apps in one PR.
3. Never change `packages/*` inside a tool PR. Kit change = separate PR with a reason.
4. No hard-coded colours, sizes or fonts in apps. Tokens only.
5. Migration PRs add no features. Ideas → `PARKING-LOT.md`.
6. Every PR attaches before/after screenshots (Ink + Paper, desktop + mobile).
7. A tool is done only when the acceptance checklist passes.

---

## 6. Risks

| Risk | Mitigation |
|---|---|
| Rewrite cost on single-file HTML tools is higher than expected | Pilot A measures it; re-estimate after Phase 2 |
| Kit keeps changing and breaks earlier tools | Screenshot tests in CI; kit frozen at v1.0 after Pilot B |
| Signal orange fails contrast on Paper | Spec rule: on Paper, Signal only for fills/large type; focus ring is Ink |
| Big images blow up project files | Store assets as compressed blobs; warn above a size limit |
| Losing local work (no accounts) | Autosave + "unsaved changes" indicator + explicit Save |
