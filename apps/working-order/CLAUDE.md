# Working Order — project instructions

Retro receipt-printer to-do app. Client-only React + Tailwind (Vite). No backend.
Full behaviour, data model, design tokens and known issues: **REBUILD_SPEC.md** (read it before changing anything).

## Rules
- Parity first. The live Emergent app is the reference. Don't change visuals, copy, timings or sounds unless asked.
- All state and mutations live in `src/hooks/useMachine.js`. Components stay presentational and call into it.
- Persistence goes only through `src/lib/storage.js`. Keep the key `receipt.machine.v1` and keep `migrate()`.
- Keep every `data-testid`; tests depend on them.
- Styling: Tailwind utilities + theme CSS variables (`--case`, `--paper`, `--ink`, `--pen`, `--accent`, …) from `lib/themes.js`. Never hard-code a theme colour that has a variable.
- Respect `settings.reducedMotion` and `prefers-reduced-motion` in every new animation.
- `_original-emergent-source/` is a read-only reference copy. Never edit it or import from it.
- Fix the issues in REBUILD_SPEC.md §6 one per commit.

## Commands (from the repo root; this app lives in the d52-tools monorepo as Tool 04)
- `pnpm --filter @d52/working-order dev` — local dev
- `pnpm --filter @d52/working-order build` — production build (sourcemaps off on purpose)
- `pnpm --filter @d52/working-order preview`, then `node apps/working-order/tests/smoke.cjs` — headless smoke test on :4175
  (`tests/smoke.py` is the original Python version)

## In d52-tools
- The root `CLAUDE.md` rules apply too. Decision D16: the page becomes D52 Paper/Ink; the machine, receipts and
  archive box are objects and keep their design; casing finishes and paper stocks stay as options.
