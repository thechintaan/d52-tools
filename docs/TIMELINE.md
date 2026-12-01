# Timeline — what we built, version by version

Internal only. Not linked from the preview site or the hub. Every version stays in git: its commit brings it back exactly as it was (all of them are on `main`, so they never go away).

**Look at an old version**
- One file: `git show <commit>:<path>` (for example `git show ef3793c:docs/mock/working-order-devices.html > /tmp/old.html`, then open it).
- A whole app: `git worktree add ../d52-old <commit>`, then `pnpm install` and run it there.

## Working Order (Tool 04)

| Commit | Date | What it was | Where |
|---|---|---|---|
| `9ce078d` | 30 Nov 2026 | Your Emergent build moved in unchanged: one receipt machine, backlog, calendar, archive box | `apps/working-order` |
| `abf1cd7` | 30 Nov 2026 | The page around the machine in D52 Paper/Ink, contrast fixes, D52 canvas chrome (rulers, crosshairs, Fig. caption) | `apps/working-order` |
| `ba3e771` | 30 Nov 2026 | Four machine shapes to choose from (A–D) | `docs/mock/working-order-machines.html` |
| `ef3793c` | 1 Dec 2026 | The rethink: a typewriter (Paper) and a retro computer (Ink) sharing one sheet; sounds, ⌘P, write back / discard; glossy orange typewriter with sculpted keys; receipt tears free and centres | `docs/mock/working-order-devices.html` — live at `/order/` |
| `163dd02` | 1 Dec 2026 | Three rooms: kraft desk calendar (file with ⌘S), the machine, a striped bin in a corner (discard with ⌘⌫); icon-only room tabs; shortcuts card | `docs/mock/working-order-devices.html` — live at `/order/` |

`apps/working-order` (the original React app) stays in the repo for reference but is no longer deployed. The two-machine design is rebuilt into it in a later step.

## Other tools

| Commit | Date | What it was |
|---|---|---|
| `ad5dab9` | 30 Nov 2026 | The locked UX prototype (D10, D11) |
| `2a08fc0` | 30 Nov 2026 | Brick Studio reskinned to D52 and renamed Bricks (merged) |
| `5c29b4d` | 30 Nov 2026 | Mosaic v0.1 built on the kit (merged) |
| `0e3e566` | 30 Nov 2026 | Pookie Memo as a website, D52 Paper/Ink (merged) |
| `ef12d3f` | 1 Dec 2026 | Design system page at `/ds/` (tokens, type, every component, patterns, machines, paper); tools index trimmed to the four tools |

Add a row whenever something meaningful lands.
