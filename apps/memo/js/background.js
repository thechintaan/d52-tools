/* Pookie Memo — background service worker.
   Its only job: make clicking the toolbar icon open the docked side panel
   (full browser height, persistent, scrollable) instead of a popup. */
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((err) => console.error("Pookie Memo: couldn't set side panel behavior", err));
