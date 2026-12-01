# Timeline — what we built, version by version

Internal only. Not linked from the preview site or the hub. Every version stays in git: the tag (or commit) brings it back exactly as it was.

**Look at an old version**
- One file: `git show <tag>:<path>` (for example `git show wo-4-two-machines:docs/mock/working-order-devices.html > /tmp/old.html`, then open it).
- A whole app: `git worktree add ../d52-old <tag>`, then `pnpm install` and run it there.

## Working Order (Tool 04)

| Tag | Date | What it was | Where |
|---|---|---|---|
| `wo-1-original` | 30 Nov 2026 | Your Emergent build moved in unchanged: one receipt machine, backlog, calendar, archive box | `apps/working-order` |
| `wo-2-d52-page` | 30 Nov 2026 | The page around the machine in D52 Paper/Ink, contrast fixes, D52 canvas chrome (rulers, crosshairs, Fig. caption) | `apps/working-order` |
| `wo-3-machine-options` | 30 Nov 2026 | Four machine shapes to choose from (A–D) | `docs/mock/working-order-machines.html` |
| `wo-4-two-machines` | 1 Dec 2026 | The rethink: a typewriter (Paper) and a retro computer (Ink) sharing one sheet; sounds, ⌘P, write back / discard; glossy orange typewriter with sculpted keys; receipt tears free and centres | `docs/mock/working-order-devices.html` — live at `/order/` |

`apps/working-order` (the original React app) stays in the repo for reference but is no longer deployed. The two-machine design is rebuilt into it in a later step.

## Other tools

| Tag | Date | What it was |
|---|---|---|
| `mosaic-0-prototype` | 30 Nov 2026 | The locked UX prototype (D10, D11) |
| `bricks-1-reskin` | 30 Nov 2026 | Brick Studio reskinned to D52 and renamed Bricks (merged) |
| `mosaic-1-kit` | 30 Nov 2026 | Mosaic v0.1 built on the kit (merged) |
| `memo-1-website` | 30 Nov 2026 | Pookie Memo as a website, D52 Paper/Ink (merged) |

Add a row (and a tag) whenever something meaningful lands.
