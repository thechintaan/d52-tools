# Pookie Memo

A memory wall: photos become perforated stamps, grouped into collections, with a weekly strip and a globe view.

- **Website first** (D15). `index.html` opens `newtab.html`, which runs as a normal web page: data lives in this browser (localStorage + IndexedDB).
- **Extension files kept for later:** `manifest.json`, `panel.html`, `js/panel.js`, `js/background.js` (new-tab override and side-panel clipper). They are not used on the website.
- **Moved in unchanged** from `thechintaan/pookie-memo` @ 7880cd6. Only changes: sample photos resized to 1600 px with all metadata (incl. GPS) removed; five unused images left behind.
- **Themes:** D52 **Paper** and **Ink** only, like every tool (follow the system setting; the toggle is shared via `d52.theme`). Only the interface follows the theme; stamps, notebooks, the punch machine, the globe and downloads keep their own design. The original Pookie look (DM fonts, Trainwreck wordmark, cream paper, cutting mat) was retired; it lives on in the `pookie-memo` repo history.
- **Contrast:** `node tests/contrast.js` checks every text on 10 screens in both themes (WCAG AA) against the assembled preview.
- **Phones:** a "coming soon" screen below 768 px until the wall has a phone layout.
- Next: phone layout, then rebuild on the kit.
