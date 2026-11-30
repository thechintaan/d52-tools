/* Pookie Memo — clip side panel. Click the toolbar icon on any page to dock
   this panel and pull its images into a picker, then punch the chosen ones
   straight into a collection. No content script is injected persistently —
   chrome.scripting.executeScript runs one-off functions in the active tab
   only when this panel asks for them (on open, and again per image on save). */
(function () {
  const MIN_DIM = 140; // filters out icons, avatars, nav logos — real photos are bigger
  const BATCH_RATIOS = { portrait: 3 / 4, landscape: 4 / 3, square: 1 };
  const MAX_EDGE = 2000;

  const grid = document.getElementById("clipGrid");
  const sub = document.getElementById("clipSub");
  const colSel = document.getElementById("clipCol");
  const saveBtn = document.getElementById("clipSave");
  const selectAllBtn = document.getElementById("clipSelectAll");
  const rescanBtn = document.getElementById("clipRescan");

  const items = []; // { src, w, h, tile, tabId }
  let colInput = null;
  const NEW_COL = "__new__";

  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  // ---- runs INSIDE the target page (self-contained, no outer closures) ----
  // Filters out icons/logos/nav banners, not just tiny tracking pixels — those
  // are small on one axis but pass a plain min-dimension check, and cropped
  // via object-fit:cover they just look like flat colour bands, not photos.
  function extractImagesInPage(minDim) {
    const seen = new Set();
    const out = [];
    document.querySelectorAll("img").forEach((img) => {
      const src = img.currentSrc || img.src;
      if (!src || seen.has(src) || src.indexOf("data:") === 0) return;
      const w = img.naturalWidth, h = img.naturalHeight;
      if (w < minDim || h < minDim) return;
      const ratio = w / h;
      if (ratio > 2.4 || ratio < 1 / 2.4) return; // banners / sidebars / dividers
      seen.add(src);
      out.push({ src, w, h });
    });
    out.sort((a, b) => b.w * b.h - a.w * a.h); // likely-real photos first
    return out;
  }
  // Fetching from the page's own context sidesteps the CORS issues a fetch
  // from the popup's extension-origin would otherwise hit.
  function fetchAsDataURL(url) {
    return fetch(url)
      .then((r) => r.blob())
      .then((blob) => new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.onerror = () => rej(r.error);
        r.readAsDataURL(blob);
      }));
  }

  function coverCrop(imgEl, aspect, maxEdge) {
    const iw = imgEl.naturalWidth, ih = imgEl.naturalHeight, srcAr = iw / ih;
    let sx, sy, sw, sh;
    if (srcAr > aspect) { sh = ih; sw = ih * aspect; sx = (iw - sw) / 2; sy = 0; }
    else { sw = iw; sh = iw / aspect; sx = 0; sy = (ih - sh) / 2; }
    const k = Math.min(1, maxEdge / Math.max(sw, sh));
    const cw = Math.max(1, Math.round(sw * k)), ch = Math.max(1, Math.round(sh * k));
    const canvas = document.createElement("canvas"); canvas.width = cw; canvas.height = ch;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, cw, ch);
    return canvas;
  }
  function canvasToBlob(canvas, q) { return new Promise((res) => canvas.toBlob(res, "image/jpeg", q || 0.92)); }

  async function getActiveTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return tab;
  }

  function addTile(r, tabId, tabUrl) {
    const tile = el("div", "clip-tile");
    const img = document.createElement("img");
    img.src = r.src; img.loading = "lazy"; img.alt = "";
    tile.appendChild(img);
    tile.appendChild(el("div", "clip-check", "✓"));
    tile.addEventListener("click", () => { if (tile.classList.contains("saved")) return; tile.classList.toggle("on"); updateFooter(); });
    grid.appendChild(tile);
    items.push({ src: r.src, w: r.w, h: r.h, tile, tabId, tabUrl });
  }

  function selected() { return items.filter((it) => it.tile.classList.contains("on") && !it.tile.classList.contains("saved")); }
  function updateFooter() {
    const n = selected().length;
    saveBtn.disabled = n === 0;
    saveBtn.textContent = n ? "Save " + n : "Save";
  }

  selectAllBtn.addEventListener("click", () => {
    const remaining = items.filter((it) => !it.tile.classList.contains("saved"));
    const allOn = remaining.length > 0 && remaining.every((it) => it.tile.classList.contains("on"));
    remaining.forEach((it) => it.tile.classList.toggle("on", !allOn));
    selectAllBtn.textContent = allOn ? "Select all" : "Select none";
    updateFooter();
  });

  async function fillCol() {
    const names = (await Store.listCollections()).sort((a, b) => a.localeCompare(b));
    colSel.innerHTML = "";
    names.forEach((n) => { const o = document.createElement("option"); o.value = o.textContent = n; colSel.appendChild(o); });
    const nu = document.createElement("option"); nu.value = NEW_COL; nu.textContent = "+ new collection…";
    colSel.appendChild(nu);
    colSel.value = names.length ? names[0] : NEW_COL;
    if (!names.length) swapToNewCollectionInput();
  }
  function swapToNewCollectionInput() {
    colInput = document.createElement("input");
    colInput.className = "col-field col-new"; colInput.placeholder = "Collection name";
    colSel.replaceWith(colInput);
  }
  colSel.addEventListener("change", () => { if (colSel.value === NEW_COL) swapToNewCollectionInput(); });
  function colValue() { return ((colInput ? colInput.value : colSel.value) || "").trim() || "Uncategorized"; }

  let busy = false; // guards against a tab-switch rescan mid-save
  let lastScannedTabId = null;

  // activeTab only covers the tab that was active at the moment you actually
  // clicked the toolbar icon — a button click inside this already-open panel,
  // or switching tabs, doesn't renew it. When a scan hits that wall, ask for
  // access to just this one site, in context (a small native Chrome prompt,
  // not the scary "read all sites" install-time one).
  async function ensureAccess(url) {
    let origin;
    try { origin = new URL(url).origin + "/*"; } catch (e) { return false; }
    try {
      if (await chrome.permissions.contains({ origins: [origin] })) return true;
      return await chrome.permissions.request({ origins: [origin] });
    } catch (e) {
      return false;
    }
  }

  async function scanTab(tab) {
    try {
      const injected = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: extractImagesInPage, args: [MIN_DIM] });
      return (injected[0] && injected[0].result) || [];
    } catch (e) {
      sub.textContent = "Needs permission to read this page…";
      const ok = await ensureAccess(tab.url);
      if (!ok) return null; // user declined, or the URL can't be granted (e.g. a Chrome system page)
      const injected = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: extractImagesInPage, args: [MIN_DIM] });
      return (injected[0] && injected[0].result) || [];
    }
  }

  async function rescan() {
    if (busy) return;
    const tab = await getActiveTab();
    if (!tab || !tab.id) return;
    if (tab.id === lastScannedTabId) return; // same tab, nothing changed
    lastScannedTabId = tab.id;

    grid.innerHTML = "";
    items.length = 0;
    selectAllBtn.textContent = "Select all";
    selectAllBtn.hidden = false;
    updateFooter();

    if (!/^https?:/.test(tab.url || "")) {
      sub.textContent = "Open a regular webpage to clip images from it.";
      selectAllBtn.hidden = true;
      return;
    }
    sub.textContent = "Scanning the page…";
    const results = await scanTab(tab);
    if (results === null) {
      sub.textContent = "Can't read this page without permission — click Rescan to try again.";
      selectAllBtn.hidden = true;
      return;
    }
    if (!results.length) {
      sub.textContent = "No images found on this page.";
      selectAllBtn.hidden = true;
      return;
    }
    sub.textContent = results.length + (results.length === 1 ? " image found" : " images found");
    results.forEach((r) => addTile(r, tab.id, tab.url));
    updateFooter();
  }

  // The panel stays docked as you browse, so it's worth auto-rescanning when
  // the SAME tab navigates somewhere new. It deliberately does NOT rescan on
  // a plain tab switch: activeTab only grants access to the tab that was
  // active when you clicked the toolbar icon, not to tabs you switch to
  // afterward — that would just fail silently. Switching tabs and wanting to
  // clip the new one needs a fresh click on the icon (or the Rescan button,
  // which will succeed if that click already happened).
  chrome.tabs.onUpdated.addListener((tabId, info) => {
    if (info.status === "complete" && tabId === lastScannedTabId) {
      lastScannedTabId = null; // same tab, new page — worth a fresh look
      rescan();
    }
  });
  rescanBtn.addEventListener("click", () => { lastScannedTabId = null; rescan(); });

  saveBtn.addEventListener("click", async () => {
    const picks = selected();
    if (!picks.length) return;
    busy = true;
    saveBtn.disabled = true;
    const collection = colValue();
    const n = picks.length;
    const base = Date.now() - (n - 1) * 1000; // stagger, preserving pick order
    for (let i = 0; i < n; i++) {
      saveBtn.textContent = "Saving " + (i + 1) + "/" + n + "…";
      const it = picks[i];
      try {
        const injected = await chrome.scripting.executeScript({ target: { tabId: it.tabId }, func: fetchAsDataURL, args: [it.src] });
        const dataUrl = injected[0] && injected[0].result;
        if (!dataUrl) throw new Error("no data");
        const img = new Image();
        await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = dataUrl; });
        const isLandscape = img.naturalWidth >= img.naturalHeight * 1.05;
        const fmt = isLandscape ? "landscape" : "portrait";
        const canvas = coverCrop(img, BATCH_RATIOS[fmt], MAX_EDGE);
        const blob = await canvasToBlob(canvas, 0.92);
        const id = "clip" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + i;
        await Store.putImage(id, blob);
        await Store.save({
          id, name: "Untitled", description: "", collection, imageRef: id, format: fmt,
          aspectRatio: canvas.width + " / " + canvas.height,
          createdAt: new Date(base + i * 1000).toISOString(), rotation: Math.random() * 6 - 3,
          sourceUrl: it.tabUrl || "",
        });
        it.tile.classList.remove("on"); it.tile.classList.add("saved");
      } catch (e) {
        it.tile.classList.add("failed");
      }
    }
    const failed = picks.filter((it) => it.tile.classList.contains("failed")).length;
    saveBtn.textContent = failed ? "Saved (" + failed + " failed)" : "Saved ✓";
    busy = false;
    // The panel stays open — you're likely still browsing the same page —
    // so settle back to a normal "Save" state instead of closing anything.
    setTimeout(updateFooter, failed ? 1800 : 900);
  });

  fillCol();
  rescan();
})();
