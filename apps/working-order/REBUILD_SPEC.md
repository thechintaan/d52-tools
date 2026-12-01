# Working Order — rebuild spec

> "A to-do machine, not a to-do list." A fake thermal receipt printer for your day.
> Recovered from the live Emergent deployment (`receipt-machine.preview.emergentagent.com`) on 30 Nov 2026,
> then checked against the running app by hand.

## 0. How this was recovered (read this first)

The Emergent preview serves a **development build** with a public source map at `/static/js/bundle.js.map`.
That map contains the full original source (`sourcesContent`), so this is **the real code, not a reconstruction**:

| Thing | How it was recovered | Confidence |
|---|---|---|
| All 18 JS/JSX files under `src/` | verbatim from the source map | exact |
| `index.css` (Tailwind source) | verbatim, from the CSS module's embedded map | exact |
| `tailwind.config.js` | **not shipped**, rebuilt from compiled CSS (only font stacks were customised) | high |
| `index.html` meta, title, favicon | copied from the live DOM | exact |
| `package.json` versions | **not shipped**, picked current stable versions | n/a |

`_original-emergent-source/` is the untouched copy. `src/` is the same code with three changes:
`index.js` → `main.jsx` (React Query provider removed, it was never used), `App.js` → `App.jsx`,
and `index.css` has the Emergent debug rule removed and self-host font URLs added.

**Security note:** anyone can pull your source from the Emergent preview the same way. If that matters, take the preview down or ask Emergent for a production build. The new `vite.config.js` sets `sourcemap: false`.

## 1. Stack

| | Emergent original | This clone |
|---|---|---|
| Bundler | CRA/craco webpack **dev server** (HMR, react-refresh in prod!) | Vite 5 |
| UI | React + Tailwind 3 + lucide-react | same |
| State | one custom hook (`useMachine`) + `localStorage` | same |
| Backend | **none used.** No `fetch` anywhere. Storage adapter comment mentions a future FastAPI + Mongo adapter | none |
| Extras injected by Emergent | PostHog (session recording, dead-click autocapture, surveys, web vitals), `emergent-main.js`, Cloudflare beacon, an iframe + badge div after `#root`, `[data-debug-wrapper]` CSS | **all removed** |

Run: `npm install && npm run dev`. Build: `npm run build` (verified: 1592 modules, ~64 KB gzip JS).

## 2. File map

```
src/
  main.jsx                 entry (was index.js)
  App.jsx                  renders <Machine/>
  index.css                Google Fonts import, local fonts, keyframes, scrollbar
  hooks/useMachine.js      ALL state + mutations + persistence + daily rollover
  lib/storage.js           localStorage adapter (key: receipt.machine.v1) + migration
  lib/commands.js          slash-command parser + help text
  lib/dates.js             dayKey/tomorrowKey/prettyDate/shortDate/clockTime
  lib/sound.js             Web Audio synth sounds (no audio files)
  lib/themes.js            3 casings × 2 paper stocks as CSS custom properties
  components/
    Machine.jsx            page shell, print/crumple orchestration, help modal, wiring
    TopBar.jsx             6 round icon buttons (backlog w/ badge, calendar, sound, motion, settings, help)
    TerminalScreen.jsx     input + queue screen; notepad (script) vs green CRT (cli) skin
    ModeSwitch.jsx         SCRIPT ⇄ CLI toggle
    ReceiptPaper.jsx       the receipt: torn edges (clip-path), header, lines, totals, progress, barcode
    ReceiptLine.jsx        one line: drag to strike, tap to edit, ink aging
    ArchiveBox.jsx         cardboard box (bottom-right) → bottom sheet → sheet detail → reprint
    BacklogDrawer.jsx      bottom sheet of rolled-over items
    CalendarWall.jsx       kraft wall calendar of receipts per day → day detail w/ sheet tabs
    SettingsPanel.jsx      reprint mode, paper stock, casing finish
```

## 3. Data model (localStorage `receipt.machine.v1`)

```jsonc
{
  "days": {
    "2026-11-30": {
      "date": "2026-11-30",
      "receipts": [                       // many per day; the LAST one with archivedAt=null is "live"
        { "id": "mx33ejhphfkro",
          "printedAt": "2026-11-30T09:55:43.021Z",
          "archivedAt": "2026-11-30T09:56:01.559Z",   // null = live sheet
          "items": [
            { "id": "…", "text": "design review deck", "done": true,
              "createdAt": "…", "doneAt": "…", "project": null, "editedAt": "…?" } ] } ] } },
  "backlog": [ { "id": "…", "text": "reply to recruiter", "fromDate": "2026-11-30", "project": "l81" } ],
  "rolled":  { "2026-11-29": true },          // days already rolled into backlog
  "settings": { "mode": "script|cli", "sound": true, "reducedMotion": false,
                "theme": "thermal|kraft|graphite", "paper": "thermal|kraft",
                "reprintMode": "full|unfinished|new" }
}
```
`migrate()` upgrades old saves where a day held a flat `items[]` into one receipt. Keep it.
IDs: `Date.now().toString(36) + random base36`.
**Data does not carry over** from the Emergent domain to a new domain (localStorage is per-origin).

## 4. Behaviour spec

### 4.1 Input + queue (TerminalScreen)
- Input autofocuses once state loads. Placeholder: script `what's on today?` / cli `type a task or /help`.
- **Enter with text** → parse; a known command runs, anything else is appended to the queue (sound `enter`).
- **Enter on empty input** → print the queue (same as the PRINT button).
- **Backspace on empty input** → pops the last queued line (sound `undo`).
- Each queued row has an × to remove it. Header shows `QUEUE 03` (zero-padded).
- Every printable keystroke plays `key` (script) or `keyMech` (cli).
- A notice line under the input shows status messages; they auto-clear after 4.2 s.

### 4.2 Slash commands (lib/commands.js) — forgiving: unknown `/foo` becomes a task + a notice
| Command | Effect |
|---|---|
| `/backlog` | open backlog drawer |
| `/calendar` | open calendar wall |
| `/help` | help modal |
| `/clear` | empty the queue |
| `/print` | print the queue |
| `/print backlog` | move ALL backlog items into the queue (removes them from backlog) |
| `/move tomorrow` | move unfinished live lines into tomorrow's live receipt (creates one if needed) |
| `/move <name>` | tag every unfinished live line with `#name` (shown on the receipt in small caps) |
| `/tear` | archive the live sheet (same as "archive sheet" link) |
| `/sound off` / `/sound mute` / `/sound <anything>` | mute / unmute |
| `/move` (no arg) | treated as a task |

### 4.3 Printing pipeline (Machine.doPrint → useMachine.printLines)
1. Nothing to print → notice `nothing queued — type something first`.
2. Notice `printing a fresh copy · N new line(s)`.
3. If a live sheet exists: play `crumple`, run the `crumple` CSS animation for **560 ms** (the sheet flies toward the archive box at bottom-right), the box "thumps".
4. `printLines`: the current live receipt gets `archivedAt=now`; a **new receipt** is pushed with `carried + fresh` lines. What carries depends on `settings.reprintMode`:
   - `full` → every line (crossed ones stay crossed), new ids
   - `unfinished` (default) → only uncrossed lines
   - `new` → nothing carried
5. Paper feed: `print` sound (motor whir + one tick per line), `feed` keyframe on the sheet, each line fades in with `printLine` keyframe staggered **260 ms** (120 ms if more than 8 lines). Printing lasts `420 + min(lines,14) × stagger` ms; PRINT shows `printing…` and is disabled until it's done.
6. Machine scales to 0.95 once a receipt exists; empty state ("MACHINE LOADED / type a task, hit print.") shows when there's no live sheet.

### 4.4 Receipt lines (ReceiptLine)
- **Drag horizontally ≥ 45% of the row width** → toggle done (red pen stroke follows the pointer; `pen` sound after 8 px, `penDone`/`undo` at the end). Pointer capture + `touch-none` so it works on touch.
- **Tap (moved < 6 px)** → inline edit input. Enter/blur saves; Escape cancels; **empty text deletes** the line; a `DEL` button deletes.
- Crossed lines: faded text + two SVG ink strokes animated with `inkWipe`.
- **Ink aging:** age = hours since `doneAt` / 8 (capped at 1). It adds blur and fade, thickens the stroke, and after 0.12 a third smudge stroke appears. Re-rendered every 60 s.
- Footer: `ITEMS nn · CROSSED nn`, ink progress bar, `no refunds on unfinished days` → `all served · thank you` at 100%, fake barcode (34 bars).
- Torn top/bottom edge = `clip-path` polygon with 40 teeth, 7 px deep. Faint horizontal scanlines.

### 4.5 Archive (ArchiveBox)
- Fixed cardboard box bottom-right, label `ARCHIVE · n`. Click → kraft bottom sheet grouped by date (newest first), each row: time archived, lines joined with ` · `, `done/total`.
- Row → full read-only receipt + **"reprint unfinished onto today"** (prints its uncrossed lines through the normal print pipeline).
- "archive sheet · x/y crossed" link under the receipt (and `/tear`) archives the live sheet; **unfinished lines go to the backlog**. Notice: `crumpled · n unfinished to backlog` or `crumpled · all done, nice`.

### 4.6 Backlog + daily rollover
- On load, for every past day not yet in `rolled`: every unfinished line on **every** receipt of that day is pushed to the backlog, and the day is marked rolled. Notice: `n unfinished items rolled into backlog`.
- Drawer: rows show `30 NOV` + text, with a printer icon (print just this one) and a trash icon (drop it). "print all onto today" prints everything. Printing removes the items from the backlog.
- TopBar backlog icon shows a count badge.

### 4.7 Calendar wall (CalendarWall)
- A kraft, Braun-poster-style wall calendar: `n receipts filed`, big red year, ‹ prev / next › month (3-letter), Sun-first grid, weekends shaded and red, `today` tag.
- Days with receipts show up to 4 tiny paper slips and `×n`. Click → modal with a tab per sheet (`HH:MM · done/total`), the read-only receipt, and "reprint unfinished onto today".

### 4.8 Settings (SettingsPanel) — every change plays `switchFlip`
- What prints on a fresh copy: full / unfinished only / new lines only.
- Paper stock: Thermal / Kraft (Kraft paper also turns the dashed rules red).
- Casing finish: Thermal / Kraft / Graphite.

### 4.9 TopBar
backlog · calendar · mute/unmute (Volume2/VolumeX) · motion on/off (Waves icon dims) · settings · help.
**Reduced motion** skips the crumple, feed, line reveal and ink wipe. CSS also honours `prefers-reduced-motion`.

## 5. Design tokens

**Fonts** (Tailwind overrides): `font-serif` = Papernotes → DM Serif Display → DM Serif Text; `font-mono` = Departure Mono → DM Mono; `font-sans` = DM Sans. Google Fonts load DM Sans/Mono/Serif.
⚠️ **Papernotes and Departure Mono load only via `local()`.** The handwritten notepad look only appears on machines with those fonts installed. Everyone else gets DM Serif Display, so the receipt looks serif, not handwritten. The clone adds `url("/fonts/…woff2")` fallbacks: put the files in `public/fonts/`. Departure Mono is OFL, so it can be self-hosted. **Check the Papernotes licence** before self-hosting it.

**Casing themes** (`lib/themes.js`, applied as CSS vars on the root):

| var | thermal | kraft | graphite |
|---|---|---|---|
| --case | #E6E2D8 | #C79A64 | #3B3A37 |
| --case-2 | #D8D3C5 | #B58A57 | #2E2D2B |
| --stroke | #BFBAAA | #9C7546 | #54524D |
| --paper | #FDFBF7 | #F5F1E6 | #EDEAE2 |
| --ink | #1F1E1D | #23211E | #1A1A19 |
| --faded | #8C867A | #8E8672 | #7C7A72 |
| --pen | #C83B2B | #D8402C | #2B5CB8 |
| --accent | #D94E34 | #D8402C | #5B7FD6 |
| --label | #6E695E | #5C4B32 | #C9C5BA |

Kraft paper overrides: paper #DCBB8C, edge #C6A374, ink #2A211A, faded #7C674E, rule #C4482F.
Screen skins: notepad #F8F5EC with 14 px blue dot grid, ink #2B5CB8. CLI #121815 with scanlines, ink #4ADE80.
Page backdrop #151413 + radial gradient + 5% SVG turbulence noise. Machine max-w-md, radius 22 px, 4 screws, green power LED, printer slot.
Keyframes in `index.css`: blink, feed, printLine, crumple, boxThump, inkWipe, slideUp, pinDrop (pinDrop is defined but unused).

**Sounds** (`lib/sound.js`, all synthesised): key, keyMech, enter, switchFlip, print(lines), pen, penDone, tear, crumple, drawer, undo. The AudioContext unlocks on first Enter/Print.

## 6. Issues found during the walkthrough (fix in the rebuild)

Ranked by impact. All of these were checked in code, and the starred ones were also seen in the live app.

1. ★ **Fonts are local-only.** The core visual identity is missing for every visitor who doesn't have them installed. Self-host both.
2. ★ **Source code is public** via the Emergent dev source map (see §0).
3. ★ **Receipt header shows the current time, not when it printed.** `ReceiptPaper` calls `clockTime()` with no argument, so archived and calendar sheets show "now". Seen live: tab 15:25 vs header 15:26. Fix: pass `printedAt` in.
4. **Rollover only runs on page load.** If the tab stays open past midnight, `today` silently flips (the 60 s tick re-renders), yesterday's live sheet disappears from view, and nothing rolls until reload. Fix: run the rollover when `dayKey()` changes and on `visibilitychange`.
5. **`reprintMode: "new"` breaks "nothing is lost".** Unfinished lines are archived but not sent to the backlog. Fix: push them to the backlog, or relabel the option.
6. ★ **Project tags are dropped** when reprinting from the backlog, archive or calendar (only `text` is passed to `printLines`). They're also not shown in the backlog or read-only views. Fix: pass `{text, project}` objects through.
7. ★ **No keyboard dismissal or focus management.** Escape doesn't close any overlay, there's no focus trap, and focus doesn't return to the input after closing settings or a drawer (live: typed text went nowhere). Fix: shared `<Overlay>` with Esc, focus trap, restore focus to `inputRef`.
8. ★ **Help text loses its column alignment.** Multiple spaces collapse. Fix: `whitespace-pre` on the help lines.
9. **Inconsistent font mode in read-only views.** The archive detail always renders in script mode, while the calendar uses the current mode.
10. **Double print sound** when printing a single backlog item (`sound.print(1)` and again inside `doPrint`).
11. **`/move tomorrow` creates tomorrow's receipt with `printedAt = now`**, so the calendar marks a future day as already printed.
12. **Crumple flight is hard-coded** (`translate(38vw, 46vh)`) and won't land on the box on mobile or other viewports. Compute it from the box's rect.
13. ★ **The ▋ block cursor sits at the far right** of the input, not at the caret (cosmetic; it only shows when the input is empty).
14. **localStorage only.** No export, import or sync, and clearing site data wipes everything. The `storage` adapter is the seam for adding one.
15. Minor: `useMachine` declares `firstSave` but never uses it. The `pinDrop` keyframe is unused. `nowTs` ticks every 60 s and re-renders the whole tree.

## 7. Suggested rebuild order (for Claude Code)

1. **Parity:** `npm i && npm run dev`, then confirm it matches the live screenshots (empty state, print, strike, CLI, archive, backlog, calendar, settings × 3 themes). Don't refactor yet.
2. **Fonts:** add `public/fonts/*.woff2` and confirm they load on a machine without them installed.
3. **Fix issues 3–12** one at a time, each as its own commit, keeping every `data-testid`.
4. **Tests:** every interactive element already has a `data-testid`, so add Playwright specs (see `tests/smoke.py` for a working starting point).
5. Optional: JSON export/import in settings, a PWA manifest, a cloud storage adapter.
