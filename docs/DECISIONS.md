# Decisions

> Frozen choices. Changing one is a deliberate act: edit the line, bump the date, note why. Never changed as a side effect of tool work.

| # | Decision | Choice | Date |
|---|---|---|---|
| D1 | Visual language | D52.studio Framer project: Ink `#111210` / Paper `#F1EFE9` / Signal `#E8480C` (Burnt; changed from `#FF4F00` for contrast and a less neon feel), Inter + JetBrains Mono, square corners. Spec: `TOOL-UI-SYSTEM.md` v2 | 2026-11-27 |
| D2 | Token source of truth | `packages/tokens/tokens.json` in the repo. Framer values ported once; afterwards the repo wins | 2026-11-27 |
| D3 | Stack | Vite + React + TypeScript, Tailwind v4, shadcn/ui (owned, restyled), pnpm + Turborepo | 2026-11-27 |
| D4 | Data model | No accounts, no server. Project file (open/save) + IndexedDB autosave + undo | 2026-11-27 |
| D5 | AI features | Bring-your-own API key, stored locally, called from the browser | 2026-11-27 |
| D6 | Hosting | One subdomain per tool: `mosaic.d52.studio` (Mosaic), `bricks.d52.studio` (Bricks), `memo.d52.studio` (Pookie Memo landing page → Chrome Web Store). Domain is on Cloudflare, so tools deploy on **Cloudflare Pages** (free, auto-deploy from GitHub, one-click custom subdomains). No Framer rewrite, no Vercel. Replaces `d52.studio/tools/<tool>` (2026-11-27) | 2026-11-30 |
| D7 | License | AGPL-3.0 (keeps the door open for a paid hosted version) | 2026-11-27 |
| D8 | v1 scope | Mosaic, Bricks, Pookie Memo. Later: EstimateOS, Heuristic Review. Out: see PLAN §2 | 2026-11-27 |
| D9 | Pilot | Mosaic (pure generator shell). Bricks second (editor shell) | 2026-11-30 |
| D10 | UI lock | Approved. Reference: `docs/mock/brick-mosaic.html`, spec v2.1. v2.2: export bar moved under the canvas (your request: keep the sidebar for inputs only) | 2026-11-30 |
| D11 | UX lock | Approved. Reference: `docs/mock/brick-mosaic-ux.html` (behaviour for the kit and Mosaic). Shared journeys: first open, own image/camera, explore + undo, save/reopen/autosave, download, mobile | 2026-11-30 |
| D12 | Workflow | You review links; Claude does all git work (branches, commits, merges, deploys) and reports what changed in plain language | 2026-11-30 |
| D13 | Bricks first, fast path | Built before Mosaic (your call, 2026-11-30). Ships as the existing app reskinned to D52 (tokens, fonts, square corners, Signal primary, no fake collaborators/Share), React bundled locally, behaviour unchanged (its 48 unit + 5 browser tests still pass), except changes you ask for in review: B for Place, PNG/JPEG/SVG export, no Build guide or Replace colour, empty groups removed, opens straight into a project. Rebuild on the kit (editor shell) is cleanup work after the pilots | 2026-11-30 |
| D14 | Tool names | **Mosaic** (image → brick mosaic) and **Bricks** (tile editor), matching the subdomains and the Framer site. New, unnamed work gets a playful name instead of "Untitled" or a number: `brick-wobbly-otter`, `mosaic-sleepy-noodle`. Folder names (`apps/brick-studio`, `docs/mock/brick-mosaic*.html`) stay as they are | 2026-11-30 |
| D15 | Web first, extensions later | Every tool ships as a website first. Pookie Memo moves into this repo (`apps/memo`) and becomes a website at `memo.d52.studio` (the real wall, not only a landing page; updates D6). Chrome extensions come after, starting with Mosaic and Bricks (Bricks needs its kit rebuild first: its runtime uses `new Function`, which extensions block). Memo's extension files are kept for that step | 2026-11-30 |
| D16 | Tool 04: Working Order | Your receipt-printer to-do app joins the tools (adds to D8). Moved in from the Emergent build with its own `REBUILD_SPEC.md`: parity first, then the page in D52 Paper/Ink; the machine, receipts and archive box are objects and keep their design, with the casing finishes (Thermal, Kraft, Graphite) and paper stocks kept as options. Home: `order.d52.studio`. Once live, take the Emergent preview down (it exposes the source and runs PostHog) | 2026-11-30 |
| D17 | Working Order is two machines | A typewriter (Paper) and a retro computer (Ink) sharing one sheet replace the single receipt machine. Until the app is rebuilt, the preview's `/order/` serves the design itself (`docs/mock/working-order-devices.html`); the original app stays in the repo, undeployed. Every version is kept and tagged, listed in `docs/TIMELINE.md` (internal, not linked). Updates D16 | 2026-12-01 |
