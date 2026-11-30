# Tool UI System — v2.2 (D52.studio)

> v2.2: the export bar moves from the bottom of the sidebar to the caption bar under the canvas (output controls live with the output). On mobile it pins to the bottom of the screen.

> v2.1: Signal changed from `#FF4F00` to Burnt `#E8480C` — less neon, black text 4.8:1, 3.4:1 on Paper.

> Shared UI/UX for every D52 tool. Supersedes v1. Visual language is taken from the D52.studio Framer project.
> Structure (layout, behaviour) was learned from the cutting-mat reference; the look is D52.
> Changing anything here = bump the version and log it in `DECISIONS.md`.

---

## 1. Principles

1. **The output is the hero.** Always visible, most of the screen, updates live.
2. **No Generate button for cheap work.** Show a Run button only for slow or paid actions; its progress shows on the canvas.
3. **Chrome is Ink, Paper and Signal. Colour belongs to the output.**
4. **Opens finished.** Good defaults and 3–9 presets; ship a sample input where a tool needs one.
5. **Progressive disclosure.** Sub-options appear only when their parent is on or "Custom" is chosen.
6. **One pattern per job.** Same card, same export bar, same label format everywhere.
7. **Reversible.** Undo/redo, Reset to defaults, no confirmation modals.
8. **Inline feedback.** Copy → ✓ for 1.5s. Toasts only for errors.
9. **Your files, your machine.** No accounts. Open, save, autosave locally.

---

## 2. Shells

### 2.1 Generator shell (controls → live output)

```
┌──────────────────────────┬───────────────────────────────────────────┐
│ META STRIP  02 · v1 · ☀  │ ┄┄┄┄┄┄┄┄┄┄ tick ruler ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄ │
│ [BRICK STUDIO] (chip)    │ ┆                                         │
│ One-line description.    │ ┆          CANVAS / OUTPUT                │
│ [Open] [Save]  ● saved   │ ┆   (Ink or Paper, centred, fits view)    │
│ ──────────────────────── │ ┆                                         │
│ 01 CARD TITLE            │ ┆                                         │
│    helper sentence       │ ┆                                         │
│    ───────────           │ ┆                                         │
│    LABEL ········ value  │ ┆                                         │
│ 02 CARD TITLE            │ ┆                                         │
│ (panel scrolls)          │ ┆                                         │
│ ──────────────────────── │                                           │
│ D52.STUDIO · 作品        │ Fig. 01 — name     [FMT▾][ DOWNLOAD ][⧉]  │
└──────────────────────────┴───────────────────────────────────────────┘
```

### 2.2 Workspace shell (documents, tables, reviews)
Same header, cards, export bar and tokens. The main area holds a list, table or document instead of a canvas; the sidebar becomes an inspector for the selection.

### 2.3 Layout numbers
- Sidebar `384px`, padding `24px`, `16px` between cards. Only the card list scrolls.
- Canvas fills the rest. Tick rulers on top and left edges (`Tick` colour). Output fits with `24–48px` breathing room.
- Mobile (<768px): canvas on top (~45vh, sticky), controls below, export bar fixed to bottom.

---

## 3. Components

| Component | Spec |
|---|---|
| **Meta strip** | JetBrains Mono 11px uppercase, muted. Tool number · version · theme toggle. Mirrors the site's Meta strip. |
| **Title chip** | Tool name in Inter 700 16px, Signal background, Ink text, `2px 6px` padding, square. |
| **Card** | Surface fill, 1px Line border, **radius 0**, padding 16px. Index number (`01`) + Title (Inter 600 15px) → Helper (Mono 11px muted) → Seam (1px Line) → controls. |
| **Spec row (field)** | Two layouts only. **Chip groups and inputs:** LABEL above (Mono 11px uppercase +0.04em, muted, 8px gap), controls below, 16px between groups. **Switches:** LABEL left, switch right, one row. Never mix the two for the same kind of control. |
| **Input / Select** | Height 36px, radius 0, 1px Line border, transparent fill, Inter 14px, padding `0 12px`. Numbers show units. |
| **Toggle row** | Square-ish switch 32×18 (track radius 0, thumb square). Nested controls indented 16px with a 1px Line rail on the left; animate height 150–200ms. |
| **Slider** | LABEL · track (1px Line, Signal fill) · value in Mono with unit. |
| **Preset chips** | Mono 11px uppercase, 1px Line border, square. Selected = Ink/Paper inverted fill. "Custom" last, opens pre-filled with current preset. |
| **Repeatable list** | `[label][input][−]` rows, `+ ADD` text button, sensible max. |
| **Export bar** | In the caption bar under the canvas, right-aligned, after the figure caption: `[tool export options][Format ▾ 88px][DOWNLOAD — primary][⧉ 36×36]`, 8px gap, 36px height. Tool-specific options (e.g. Include frame) sit to its left as switches. Primary = Signal fill, Ink text, Mono uppercase. Mobile: the same bar pins to the bottom of the screen. |
| **Project bar** | `[OPEN] [SAVE]` ghost buttons + save state (`● SAVED` / `○ UNSAVED`). |
| **Buttons** | Primary (Signal), Ghost (transparent, hover Surface), Icon (36×36 ghost). All radius 0. |
| **Focus** | `2px` ring, `2px` offset. Signal on both themes (≥3:1 on Ink and Paper). |
| **Footer** | `D52.STUDIO` Mono 11px muted + optional Japanese sub-label. |

---

### 3.1 Copy rules
- Card titles are one plain noun for what the user is deciding (Source, Size, Frame, Look). Never reuse a card title as a control label elsewhere.
- One word per concept across the tool: if the unit is "bricks", it is never also "studs" or "pieces".
- Helper text is at most two short sentences, each on its own line: what the card does, then the one thing worth knowing. Same for the tool description. Hints about gestures belong on the canvas, not in helpers.
- Switch labels describe the "on" state ("Crop to fill", "White mat").

## 4. Behaviour

- **Live preview.** Text/number inputs debounced ~100ms; toggles, chips, sliders immediate.
- **Project file.** `{ tool, version, savedAt, state, assets }`. Open via File System Access API (fallback file input) or drag onto canvas. Save overwrites when possible, else downloads.
- **Autosave** to IndexedDB; restore on reload. Unsaved indicator in the project bar.
- **Undo/redo** `⌘Z / ⇧⌘Z`. **Reset to defaults** ghost button at the bottom of the panel.
- **Shortcuts.** `⌘S` save project, `⌘E` export, `⌘O` open. `⌘C` copies output only when focus is not in an input.
- **Validation** inline: clamp numbers, never a modal.
- **Empty / loading** states live on the canvas.
- **Theme.** Ink (dark) and Paper (light). Default to system; toggle overrides and is remembered.
- **Motion.** 150–200ms ease-out; respect `prefers-reduced-motion`.
- **AI tools.** Bring-your-own key, stored locally, with a visible "key stays in this browser" note.

---

## 5. Tokens

```css
:root {
  /* type */
  --font-display: "Inter", system-ui, sans-serif;        /* 600–700, tracking -0.03em to -0.05em */
  --font-mono: "JetBrains Mono", ui-monospace, monospace; /* 500, uppercase, +0.04em */
  --text-2xs: 11px;  /* labels, meta, footer */
  --text-xs: 12px;   /* helpers */
  --text-sm: 14px;   /* inputs, buttons */
  --text-md: 15px;   /* card titles */
  --text-lg: 16px;   /* tool name */
  --label-tracking: 0.04em;

  /* shape */
  --radius: 0px;           /* everything */
  --radius-round: 9999px;  /* only circular icons/badges */
  --border: 1px;
  --rule: 1.5px;           /* emphasis rules */

  /* size & space (4px base) */
  --control-h: 36px;
  --sidebar-w: 384px;
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-6: 24px;

  /* brand (fixed) */
  --signal: #E8480C;
  --ink: #111210;
  --paper: #F1EFE9;
}

/* INK — dark */
[data-theme="ink"] {
  --background: #111210;
  --canvas: #111210;
  --surface: #1A1B19;
  --line: rgba(241, 239, 233, 0.18);
  --tick: rgba(241, 239, 233, 0.40);
  --muted: rgba(241, 239, 233, 0.60);     /* ≈6.6:1 */
  --foreground: #F1EFE9;
  --accent: #E8480C;                       /* ≈4.8:1 on Ink — OK for text */
  --accent-foreground: #111210;
  --accent-soft: #7A2A0A;
  --ring: #E8480C;
}

/* PAPER — light */
[data-theme="paper"] {
  --background: #F1EFE9;
  --canvas: #F1EFE9;
  --surface: #E6E3DA;
  --line: rgba(17, 18, 16, 0.18);
  --tick: rgba(17, 18, 16, 0.40);
  --muted: rgba(17, 18, 16, 0.62);        /* ≈5:1 */
  --foreground: #111210;
  --accent: #E8480C;                       /* ≈3.4:1 — fills, rules, focus ring, large type; never small text */
  --accent-foreground: #111210;
  --accent-soft: #FFB08A;
  --ring: #E8480C;  /* ≥3:1, passes for focus */
}
```

Map these to shadcn's variables in `packages/tokens`. Never hard-code values in components.

### Output palettes (optional presets for what tools produce, not the chrome)
From the site's case-study themes: Sage `#1F282A / #EEF0E8 / #BDC8A9` · Teal `#A2CFC8 / #1B2422 / #B4523D` · Navy `#25324A / #EEF1F5 / #A6D98A` · Plum `#2A2830 / #F1EFE9 / #FF8A5B` · Cream `#ECEADB / #2C3B57 / #4A6BA8` · Oxblood `#9A322C / #F6EEE7 / #F2C96E` (bg / fg / accent).

---

## 6. Acceptance checklist (a tool is done when all pass)

- [ ] Opens with a finished-looking result; nothing to configure first.
- [ ] Every control updates the output live (or a marked Run button for slow/paid actions).
- [ ] Cards follow Index + Title → Helper → Seam → Controls.
- [ ] Labels are Mono uppercase +0.04em; values show units.
- [ ] No rounded corners except circular icons.
- [ ] Ink and Paper both correct; system default respected; toggle remembered.
- [ ] No Signal-coloured small text on Paper (3.4:1). Clickable text ≥ 4.5:1. Visible focus ring everywhere.
- [ ] Open / Save project file works; reload restores autosave; undo/redo works.
- [ ] Export bar identical in structure to other tools; Copy shows inline ✓.
- [ ] No hard-coded colours, sizes or fonts outside tokens.
- [ ] Mobile: canvas on top, controls below, export bar reachable.
- [ ] Screenshot tests updated (Ink + Paper, desktop + mobile).
