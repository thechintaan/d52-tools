# Pookie Memo

A memory wall: photos become perforated stamps, grouped into collections, with a weekly strip and a globe view.

- **Website first** (D15). `index.html` opens `newtab.html`, which runs as a normal web page: data lives in this browser (localStorage + IndexedDB).
- **Extension files kept for later:** `manifest.json`, `panel.html`, `js/panel.js`, `js/background.js` (new-tab override and side-panel clipper). They are not used on the website.
- **Moved in unchanged** from `thechintaan/pookie-memo` @ 7880cd6. Only changes: sample photos resized to 1600 px with all metadata (incl. GPS) removed; five unused images left behind.
- **Themes** (`js/theme.js`, end of `css/wall.css`): D52 **Paper** and **Ink** are the default and follow the system setting (shared with every tool via `d52.theme`). **Pookie** is the original look, opt-in, Memo only (`d52.memo.theme`). The theme button cycles Paper → Ink → Pookie. Only the interface changes; stamps, notebooks, the punch machine, the globe and downloads keep their own design.
- **Phones:** a "coming soon" screen below 768 px until the wall has a phone layout.
- Next: phone layout, then rebuild on the kit.
