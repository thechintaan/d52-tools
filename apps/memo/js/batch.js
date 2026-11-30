/* Pookie Memo — batch add (multiple photos at once into one collection).
   No interactive positioning: each photo is auto cover-cropped to the chosen
   format, shown in a quick review grid (rename / remove), then punched together. */
(function (global) {
  const BATCH_RATIOS = { portrait: 3 / 4, landscape: 4 / 3, square: 1 };
  const FMT_LABEL = { portrait: "Portrait", landscape: "Landscape", square: "Square" };
  const MAX_EDGE_FINAL = 2000, MAX_EDGE_PREVIEW = 480;

  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function isHeic(f) { return /image\/hei(c|f)/i.test(f.type || "") || /\.hei[cf]$/i.test(f.name || ""); }
  function humanize(name) { return (name || "").replace(/\.[a-zA-Z0-9]+$/, "").replace(/[_-]+/g, " ").trim(); }

  // Centered cover-crop of a decoded <img> to a target aspect ratio.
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

  const BatchCapture = { open(prefillCollection, onSaved) { new Session(prefillCollection || "", onSaved); } };

  function Session(prefillCollection, onSaved) {
    let fmt = "portrait";
    const items = []; // { id, name, img, srcUrl, imgEl, tile }
    let busy = false;

    const root = el("section", "screen batch");
    document.body.appendChild(root);

    const head = el("div", "screen-head");
    const closeBtn = el("button", "iconbtn", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>');
    closeBtn.title = "Close"; closeBtn.setAttribute("aria-label", "Close");
    const title = el("div", "title", "Add multiple photos");
    const sub = el("div", "sub", "");
    const spacer = el("div", "spacer");
    head.append(closeBtn, title, sub, spacer);

    const toolbar = el("div", "batch-toolbar"); toolbar.hidden = true;
    const fmtT = el("div", "batch-fmt");
    Object.keys(BATCH_RATIOS).forEach((k) => {
      const b = el("button", k === fmt ? "active" : null, FMT_LABEL[k]);
      b.addEventListener("click", () => {
        if (fmt === k) return;
        fmt = k;
        [...fmtT.children].forEach((x) => x.classList.toggle("active", x === b));
        items.forEach(updatePreview);
      });
      fmtT.appendChild(b);
    });

    const NEW_COL = "__new__";
    const col = document.createElement("select"); col.className = "col-field";
    let colInput = null;
    function fillCol(names) {
      col.innerHTML = "";
      const seen = new Set();
      const wanted = (prefillCollection || "Uncategorized").trim() || "Uncategorized";
      [...names, wanted].forEach((n) => {
        if (!n || seen.has(n)) return;
        seen.add(n);
        const o = document.createElement("option"); o.value = o.textContent = n;
        col.appendChild(o);
      });
      const nu = document.createElement("option"); nu.value = NEW_COL; nu.textContent = "+ new collection…";
      col.appendChild(nu);
      col.value = wanted;
    }
    fillCol(["Uncategorized"]);
    Store.listCollections().then((names) => fillCol(names.sort((a, b) => a.localeCompare(b)))).catch(() => {});
    col.addEventListener("change", () => {
      if (col.value !== NEW_COL) return;
      colInput = document.createElement("input");
      colInput.className = "col-field col-new"; colInput.placeholder = "Collection name";
      col.replaceWith(colInput); colInput.focus();
      colInput.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { e.stopPropagation(); colInput.replaceWith(col); col.value = "Uncategorized"; colInput = null; }
      });
      colInput.addEventListener("blur", () => {
        if (colInput && !colInput.value.trim()) { colInput.replaceWith(col); col.value = "Uncategorized"; colInput = null; }
      });
    });
    function colValue() { return ((colInput ? colInput.value : col.value) || "").trim() || "Uncategorized"; }
    toolbar.append(fmtT, col);

    const grid = el("div", "batch-grid");

    const empty = el("div", "batch-empty");
    empty.appendChild(el("div", "batch-empty-t", "No photos yet"));
    empty.appendChild(el("div", "batch-empty-s", "Pick several at once — each is auto-cropped to fit, then punched together."));
    const pick = el("button", "batch-pick", "Choose Photos");
    empty.appendChild(pick);

    const footer = el("div", "batch-footer");
    const cancelBtn = el("button", "jmodal-x ghost", "Cancel");
    const addBtn = el("button", "jmodal-x", "Add Photos");
    footer.append(cancelBtn, addBtn);

    root.append(head, toolbar, grid, empty, footer);

    const fileInput = document.createElement("input");
    fileInput.type = "file"; fileInput.multiple = true;
    fileInput.accept = "image/*,.heic,.heif,image/heic,image/heif";
    fileInput.style.display = "none";
    root.appendChild(fileInput);

    function openPicker() { fileInput.value = ""; fileInput.click(); }
    pick.addEventListener("click", openPicker);
    closeBtn.addEventListener("click", close);
    cancelBtn.addEventListener("click", close);

    fileInput.addEventListener("change", async () => {
      const files = [...(fileInput.files || [])];
      if (!files.length) return;
      empty.hidden = true; toolbar.hidden = false;
      busy = true; updateFooter();
      for (let i = 0; i < files.length; i++) {
        sub.textContent = "Reading " + (i + 1) + " of " + files.length + "…";
        await addFile(files[i]);
      }
      busy = false;
      sub.textContent = items.length + (items.length === 1 ? " photo" : " photos");
      updateFooter();
    });

    async function addFile(f) {
      let blob = f;
      if (isHeic(f)) {
        try {
          if (typeof heic2any !== "function") throw new Error("decoder missing");
          blob = await heic2any({ blob: f, toType: "image/jpeg", quality: 0.9 });
          if (Array.isArray(blob)) blob = blob[0];
        } catch (e) { return; } // skip unreadable file rather than block the whole batch
      }
      const url = URL.createObjectURL(blob);
      const img = new Image();
      try {
        await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
      } catch (e) { URL.revokeObjectURL(url); return; }
      const item = { id: "b" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: humanize(f.name), img, srcUrl: url };
      items.push(item);
      renderTile(item);
    }

    function renderTile(item) {
      const tile = el("div", "batch-item");
      const stampWrap = el("div", "batch-stamp");
      const im = document.createElement("img"); im.className = "batch-thumb";
      stampWrap.appendChild(im);
      const rm = el("button", "batch-rm", "×"); rm.title = "Remove"; rm.type = "button";
      rm.addEventListener("click", () => removeItem(item));
      const nameInput = document.createElement("input");
      nameInput.className = "batch-name"; nameInput.value = item.name; nameInput.placeholder = "Untitled";
      nameInput.addEventListener("input", () => { item.name = nameInput.value; });
      tile.append(stampWrap, rm, nameInput);
      grid.appendChild(tile);
      item.tile = tile; item.imgEl = im;
      updatePreview(item);
    }

    function updatePreview(item) {
      const canvas = coverCrop(item.img, BATCH_RATIOS[fmt], MAX_EDGE_PREVIEW);
      item.imgEl.style.aspectRatio = BATCH_RATIOS[fmt];
      item.imgEl.src = canvas.toDataURL("image/jpeg", 0.82);
    }

    function removeItem(item) {
      const idx = items.indexOf(item); if (idx < 0) return;
      items.splice(idx, 1);
      item.tile.remove();
      URL.revokeObjectURL(item.srcUrl);
      sub.textContent = items.length + (items.length === 1 ? " photo" : " photos");
      if (!items.length) { empty.hidden = false; toolbar.hidden = true; }
      updateFooter();
    }

    function updateFooter() {
      addBtn.disabled = busy || items.length === 0;
      addBtn.textContent = busy ? "Working…" : "Add " + items.length + (items.length === 1 ? " Photo" : " Photos");
    }

    addBtn.addEventListener("click", async () => {
      if (busy || !items.length) return;
      busy = true; updateFooter();
      const collection = colValue();
      const n = items.length;
      const base = Date.now() - (n - 1) * 1000; // stagger timestamps, preserving pick order
      for (let i = 0; i < n; i++) {
        sub.textContent = "Adding " + (i + 1) + " of " + n + "…";
        const it = items[i];
        const canvas = coverCrop(it.img, BATCH_RATIOS[fmt], MAX_EDGE_FINAL);
        const blob = await canvasToBlob(canvas, 0.92);
        const id = "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + i;
        await Store.putImage(id, blob);
        await Store.save({
          id, name: (it.name || "").trim() || "Untitled", description: "",
          collection, imageRef: id, format: fmt, aspectRatio: canvas.width + " / " + canvas.height,
          createdAt: new Date(base + i * 1000).toISOString(), rotation: Math.random() * 6 - 3,
        });
      }
      close();
      if (onSaved) onSaved();
    });

    function close() {
      items.forEach((it) => { try { URL.revokeObjectURL(it.srcUrl); } catch (e) {} });
      document.removeEventListener("keydown", onKey);
      root.remove();
    }
    function onKey(e) { if (e.key === "Escape" && !busy) close(); }
    document.addEventListener("keydown", onKey);

    updateFooter();
    openPicker(); // jump straight to the picker, like Capture auto-starts the camera
  }

  global.BatchCapture = BatchCapture;
})(window);
