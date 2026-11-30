/* Pookie Memo — capture / punch flow (matches Figma Stamp-Maker).
   The photo sits on the green cutting mat at natural size and pans/zooms UNDER a
   fixed punch machine. The machine's transparent window is the crop. Long-press
   (or the orange button) punches: the cut stamp peels out of the window, then a
   review with a gradient pulled from the image. Full-res blobs -> IndexedDB. */
(function (global) {
  // window fractions measured from the real machine PNGs (transparent aperture)
  const FORMATS = {
    portrait:  { src: "assets/machine-portrait.png",  iw: 1024, ih: 1536, win: { l: 0.2998, t: 0.2878, r: 0.7119, b: 0.6751 }, label: "Portrait" },
    landscape: { src: "assets/machine-landscape.png", iw: 1536, ih: 1024, win: { l: 0.2923, t: 0.3037, r: 0.7064, b: 0.6396 }, label: "Landscape" },
    square:    { src: "assets/machine-square.png",    iw: 1024, ih: 1536, win: { l: 0.2842, t: 0.3125, r: 0.7354, b: 0.6536 }, label: "Square" },
  };

  const SVG = {
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    image: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8.5" cy="10" r="1.5" fill="currentColor"/><path d="M21 16l-5-5-4 4-2-2-4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  // Punch sound — created once, replayed from the start on every punch.
  const punchSound = new Audio("assets/sfx/punch.mp3");
  punchSound.volume = 0.6;
  function playPunchSound() {
    try { punchSound.currentTime = 0; punchSound.play().catch(() => {}); } catch (e) {}
  }

  const Capture = { open(prefillCollection, onSaved) { new Session(prefillCollection || "", onSaved); } };

  function Session(prefillCollection, onSaved) {
    const view = { x: 0, y: 0, s: 1 };
    let source = "camera";
    let fmt = "portrait";
    let stream = null, punching = false;
    let draftBlob = null, draftUrl = null, draftGrad = null, draftDark = false, draftAr = "3 / 4";
    const _cleanup = [];

    const root = el("section", "screen capture");
    document.body.appendChild(root);
    const stage = el("div");
    root.appendChild(stage);

    // shared media elements
    const video = document.createElement("video");
    video.autoplay = true; video.playsInline = true; video.muted = true;
    const img = el("img", "cap-img"); img.style.display = "none";
    const camMsg = el("div", "cap-msg", "Camera unavailable — tap the gallery icon to pick a photo");
    camMsg.style.display = "none";
    const fileInput = document.createElement("input");
    fileInput.type = "file"; fileInput.accept = "image/*,.heic,.heif,image/heic,image/heif"; fileInput.style.display = "none";
    const mediaBox = el("div", "cap-mediabox");
    mediaBox.append(video, img);

    let machineImg, winDiv, dragEl, hintEl, machineWrap, _hotspot;

    function build() {
      root.classList.remove("reviewing"); root.style.background = "";
      stage.innerHTML = "";

      const matbg = el("div", "cap-matbg");

      machineWrap = el("div", "cap-machine-wrap");
      machineImg = el("img", "cap-machine");
      machineImg.src = FORMATS[fmt].src;
      winDiv = el("div", "cap-win");
      const w = FORMATS[fmt].win;
      winDiv.style.left = (w.l * 100) + "%";
      winDiv.style.top = (w.t * 100) + "%";
      winDiv.style.width = ((w.r - w.l) * 100) + "%";
      winDiv.style.height = ((w.b - w.t) * 100) + "%";
      machineWrap.append(machineImg, winDiv);
      machineWrap.dataset.fmt = fmt;

      dragEl = el("div", "cap-drag");
      const orange = el("button", "cap-punch-hot"); // invisible hotspot over the orange button
      orange.title = "Punch";
      orange.addEventListener("click", doPunch);

      const top = el("div", "cap-top");
      const closeBtn = el("button", "cap-icon", SVG.close);
      const galBtn = el("button", "cap-icon right", SVG.image);
      top.append(closeBtn, galBtn);

      const zoom = el("div", "cap-zoom");
      const zin = el("button", null, "+"); const zout = el("button", null, "−");
      zoom.append(zin, zout);

      const bottom = el("div", "cap-bottom");
      hintEl = el("div", "cap-hint", "Drag to position · press & hold to punch");
      const fmtT = el("div", "cap-toggle fmt");
      Object.keys(FORMATS).forEach((k) => {
        const b = el("button", k === fmt ? "active" : null, FORMATS[k].label);
        b.addEventListener("click", () => setFmt(k));
        fmtT.appendChild(b);
      });
      const srcT = el("div", "cap-toggle");
      const camTab = el("button", source === "camera" ? "active" : null, "Camera");
      const galTab = el("button", source === "gallery" ? "active" : null, "Gallery");
      camTab.addEventListener("click", () => setSource("camera"));
      galTab.addEventListener("click", () => setSource("gallery"));
      srcT.append(camTab, galTab);
      bottom.append(hintEl, fmtT, srcT);

      // z-order: mat < media < machine < drag < hotspot < controls
      stage.append(matbg, mediaBox, machineWrap, dragEl, orange, top, zoom, bottom, fileInput);

      closeBtn.addEventListener("click", close);
      galBtn.addEventListener("click", () => setSource("gallery"));
      zin.addEventListener("click", () => zoomBy(1.2));
      zout.addEventListener("click", () => zoomBy(1 / 1.2));
      dragEl.addEventListener("wheel", (e) => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
      wireDragPress();
      sizeMachine();
      requestAnimationFrame(() => { sizeMachine(); positionHotspot(orange); });
      machineImg.addEventListener("load", () => { sizeMachine(); positionHotspot(orange); });
      positionHotspot(orange);
      sizeMedia();
      applyView();
      _hotspot = orange;
    }

    // orange punch button hotspot ~ bottom-right of the machine
    function positionHotspot(hot) {
      const r = machineWrap.getBoundingClientRect();
      if (!r.width) return;
      const bx = fmt === "landscape" ? 0.63 : 0.66, by = fmt === "landscape" ? 0.82 : 0.80;
      hot.style.left = (r.left + r.width * bx) + "px";
      hot.style.top = (r.top + r.height * by) + "px";
    }

    function activeMedia() {
      if (source === "camera" && video.videoWidth) return { el: video, w: video.videoWidth, h: video.videoHeight };
      if (img.naturalWidth) return { el: img, w: img.naturalWidth, h: img.naturalHeight };
      return null;
    }
    function sizeMachine() {
      if (!machineWrap) return;
      const vh = window.innerHeight || 700;
      machineWrap.style.height = Math.round((fmt === "landscape" ? 0.46 : 0.62) * vh) + "px";
    }
    function sizeMedia() {
      const m = activeMedia(); if (!m) return;
      const vw = window.innerWidth || 1000, vh = window.innerHeight || 700, ar = m.w / m.h;
      let h = Math.min(vh * 0.84, (vw * 0.66) / ar), w = h * ar;
      mediaBox.style.width = Math.round(w) + "px";
      mediaBox.style.height = Math.round(h) + "px";
    }
    function applyView() {
      mediaBox.style.transform =
        "translate(calc(-50% + " + view.x + "px), calc(-50% + " + view.y + "px)) scale(" + view.s + ")";
    }
    function zoomBy(f) { view.s = Math.max(0.25, Math.min(6, view.s * f)); applyView(); }

    function setFmt(k) {
      if (k === fmt) return; fmt = k;
      build();
    }

    // ---- drag pan + long-press punch ----
    function wireDragPress() {
      let d = null, timer = null, moved = false;
      const clearPress = () => { if (timer) { clearTimeout(timer); timer = null; } if (machineWrap) machineWrap.classList.remove("pressing"); };
      dragEl.addEventListener("pointerdown", (e) => {
        try { dragEl.setPointerCapture(e.pointerId); } catch (err) {}
        d = { px: e.clientX, py: e.clientY, x0: view.x, y0: view.y }; moved = false;
        machineWrap.classList.add("pressing");
        timer = setTimeout(doPunch, 520);
      });
      dragEl.addEventListener("pointermove", (e) => {
        if (!d) return;
        const dx = e.clientX - d.px, dy = e.clientY - d.py;
        if (!moved && Math.hypot(dx, dy) > 8) { moved = true; clearPress(); }
        view.x = d.x0 + dx; view.y = d.y0 + dy; applyView();
      });
      const end = () => { d = null; clearPress(); };
      dragEl.addEventListener("pointerup", end);
      dragEl.addEventListener("pointercancel", end);
    }

    // ---- sources ----
    function setSource(s) {
      source = s;
      [...stage.querySelectorAll(".cap-toggle")].forEach((t) => {
        if (t.classList.contains("fmt")) return;
        [...t.children].forEach((b) => b.classList.toggle("active", b.textContent.toLowerCase() === s));
      });
      view.x = view.y = 0; view.s = 1; applyView();
      if (s === "camera") { img.style.display = "none"; startCamera(); }
      else { stopCamera(); openPicker(); }
    }
    function startCamera() {
      camMsg.remove(); video.style.display = "";
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return cameraFailed();
      navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false })
        .then((st) => { stream = st; video.srcObject = st; video.onloadedmetadata = () => { sizeMedia(); }; video.play().catch(() => {}); })
        .catch(cameraFailed);
    }
    function cameraFailed() { video.style.display = "none"; camMsg.style.display = "flex"; stage.appendChild(camMsg); }
    function stopCamera() { video.style.display = "none"; if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } }
    function openPicker() { fileInput.value = ""; fileInput.click(); }
    fileInput.addEventListener("cancel", () => { if (source === "gallery" && img.style.display === "none") setSource("camera"); });
    // iPhone photos are HEIC — Chrome can't decode those natively, so convert
    // via the bundled heic2any (libheif) before handing the blob to <img>.
    function isHeic(f) {
      return /image\/hei(c|f)/i.test(f.type || "") || /\.hei[cf]$/i.test(f.name || "");
    }
    fileInput.addEventListener("change", async () => {
      const f = fileInput.files && fileInput.files[0]; if (!f) return;
      let blob = f;
      if (isHeic(f)) {
        const note = el("div", "cap-note", "Converting iPhone photo…");
        stage.appendChild(note);
        try {
          if (typeof heic2any !== "function") throw new Error("decoder missing");
          blob = await heic2any({ blob: f, toType: "image/jpeg", quality: 0.92 });
          if (Array.isArray(blob)) blob = blob[0]; // multi-image HEIC → first frame
        } catch (e) {
          note.remove();
          const err = el("div", "cap-note", "Couldn't read that HEIC file — try exporting it as JPEG.");
          stage.appendChild(err);
          setTimeout(() => err.remove(), 3200);
          return;
        }
        note.remove();
      }
      if (img._url) URL.revokeObjectURL(img._url);
      img._url = URL.createObjectURL(blob);
      img.onload = () => { img.style.display = ""; camMsg.remove(); view.x = view.y = 0; view.s = 1; sizeMedia(); applyView(); };
      img.src = img._url;
    });

    // ---- crop (native resolution) ----
    function crop() {
      const m = activeMedia(); if (!m) return null;
      const win = winDiv.getBoundingClientRect();
      const rect = mediaBox.getBoundingClientRect();
      const scale = rect.width / m.w; // box is media-aspect, so uniform
      const sx = (win.left - rect.left) / scale, sy = (win.top - rect.top) / scale;
      const sw = win.width / scale, sh = win.height / scale;
      const cap = Math.max(m.w, m.h, 2000);
      const k = Math.min(1, cap / Math.max(sw, sh));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(sw * k));
      canvas.height = Math.max(1, Math.round(sh * k));
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
      ctx.fillStyle = "#f1e7d4"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(m.el, -sx * k, -sy * k, m.w * k, m.h * k);
      draftAr = canvas.width + " / " + canvas.height;
      return canvas;
    }

    function gradientFrom(canvas) {
      const c = document.createElement("canvas"); c.width = 12; c.height = 12;
      const x = c.getContext("2d"); x.drawImage(canvas, 0, 0, 12, 12);
      const d = x.getImageData(0, 0, 12, 12).data;
      const band = (y0, y1) => { let r = 0, g = 0, b = 0, n = 0; for (let y = y0; y < y1; y++) for (let xx = 0; xx < 12; xx++) { const i = (y * 12 + xx) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } return [Math.round(r / n), Math.round(g / n), Math.round(b / n)]; };
      const top = band(0, 6), bot = band(6, 12);
      const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      draftDark = (lum(top) + lum(bot)) / 2 < 140;
      return "linear-gradient(155deg, rgb(" + top.join(",") + ") 0%, rgb(" + bot.join(",") + ") 100%)";
    }

    // ---- punch: peel the cut stamp out of the window, then review ----
    async function doPunch() {
      if (punching) return;
      const canvas = crop();
      if (!canvas) { if (hintEl) hintEl.textContent = "Pick a photo or enable the camera first"; return; }
      punching = true;
      machineWrap.classList.remove("pressing");
      playPunchSound();
      draftGrad = gradientFrom(canvas);
      draftBlob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.97));
      if (draftUrl) URL.revokeObjectURL(draftUrl);
      draftUrl = URL.createObjectURL(draftBlob);

      // lifting stamp positioned exactly over the window
      const win = winDiv.getBoundingClientRect();
      const lift = el("div", "punch-stamp");
      lift.style.left = win.left + "px"; lift.style.top = win.top + "px";
      lift.style.width = win.width + "px"; lift.style.height = win.height + "px";
      lift.style.backgroundImage = "url(" + draftUrl + ")";
      stage.appendChild(lift);
      requestAnimationFrame(() => lift.classList.add("lift"));
      await new Promise((r) => setTimeout(r, 620));
      stopCamera();
      showReview();
      punching = false;
    }

    // ---- review / save ----
    function showReview() {
      root.classList.add("reviewing");
      root.classList.toggle("rev-dark", draftDark);
      root.style.background = draftGrad || "";
      stage.innerHTML = "";
      const wrap = el("div", "review");
      const head = el("div", "review-head");
      const back = el("button", "iconbtn rev-back", SVG.back);
      back.title = "Reposition";
      back.addEventListener("click", () => { build(); if (source === "camera") startCamera(); });
      head.append(back, el("div", "title", "New stamp"));
      const stamp = el("div", "stamp"); stamp.style.aspectRatio = draftAr;
      const pimg = document.createElement("img"); pimg.src = draftUrl; stamp.appendChild(pimg);
      const form = el("div", "form");
      const name = document.createElement("input");
      name.className = "name-field"; name.placeholder = "Name this memory";
      const meta = el("div", "meta");
      // collection dropdown — existing collections + "new collection…"
      const NEW_COL = "__new__";
      const col = document.createElement("select"); col.className = "col-field";
      let colInput = null; // swapped in when "new collection…" is chosen
      const fillCol = (names) => {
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
      };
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
      const colValue = () => ((colInput ? colInput.value : col.value) || "").trim() || "Uncategorized";
      const desc = document.createElement("textarea"); desc.placeholder = "Add a note…";
      meta.append(col, desc);
      const row = el("div", "row");
      const discard = el("button", "ghost2", "Discard");
      const save = el("button", "save", "Save Stamp");
      row.append(discard, save);
      form.append(name, meta, row);
      wrap.append(head, stamp, form);
      stage.append(wrap);
      root.scrollTop = 0;
      setTimeout(() => name.focus(), 60);
      discard.addEventListener("click", close);
      save.addEventListener("click", async () => {
        save.disabled = true;
        const id = "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        await Store.putImage(id, draftBlob);
        await Store.save({
          id, name: (name.value || "").trim() || "Untitled",
          description: (desc.value || "").trim(),
          collection: colValue(),
          imageRef: id, format: fmt, aspectRatio: draftAr,
          createdAt: new Date().toISOString(), rotation: Math.random() * 6 - 3,
        });
        close();
        if (onSaved) onSaved();
      });
    }

    // ---- lifecycle ----
    function close() {
      stopCamera();
      if (draftUrl) URL.revokeObjectURL(draftUrl);
      if (img._url) URL.revokeObjectURL(img._url);
      document.removeEventListener("keydown", onKey);
      _cleanup.forEach((fn) => fn());
      root.remove();
    }
    function onKey(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);
    const onResize = () => { if (!root.classList.contains("reviewing")) { sizeMachine(); sizeMedia(); if (_hotspot) positionHotspot(_hotspot); } };
    window.addEventListener("resize", onResize);
    _cleanup.push(() => window.removeEventListener("resize", onResize));

    build();
    setSource("camera");
  }

  global.Capture = Capture;
})(window);
