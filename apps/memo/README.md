# Pookie Memo

A memory wall: photos become perforated stamps, grouped into collections, with a weekly strip and a globe view.

- **Website first** (D15). `index.html` opens `newtab.html`, which runs as a normal web page: data lives in this browser (localStorage + IndexedDB).
- **Extension files kept for later:** `manifest.json`, `panel.html`, `js/panel.js`, `js/background.js` (new-tab override and side-panel clipper). They are not used on the website.
- **Moved in unchanged** from `thechintaan/pookie-memo` @ 7880cd6. Only changes: sample photos resized to 1600 px with all metadata (incl. GPS) removed; five unused images left behind.
- Next: reskin to D52 (tokens, Inter + JetBrains Mono, Ink/Paper), then rebuild on the kit.
