/* Pookie Memo — share screen. A swipeable carousel of export variants:
   the stamp itself (transparent, perforated) plus gradient-background cards
   generated from the image, with Save / Copy / Share. */
(function (global) {
  const ICON = {
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M12 3v11m0 0l-4-4m4 4l4-4M5 20h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 15V5a2 2 0 012-2h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M12 15V4m0 0L8.5 7.5M12 4l3.5 3.5M6 11H5a1 1 0 00-1 1v7a1 1 0 001 1h14a1 1 0 001-1v-7a1 1 0 00-1-1h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  function el(t, c, h) { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
  function loadImage(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
  function fmtDate(iso) { try { return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return ""; } }

  // --- perforation baked into a canvas (scalloped transparent edges) ---
  function perforate(src, w, h) {
    const c = el("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d");
    x.drawImage(src, 0, 0, w, h);
    const r = Math.max(7, Math.min(w, h) * 0.024), g = r * 2.3;
    x.globalCompositeOperation = "destination-out";
    const hole = (cx, cy) => { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
    for (let px = g / 2; px < w; px += g) { hole(px, 0); hole(px, h); }
    for (let py = g / 2; py < h; py += g) { hole(0, py); hole(w, py); }
    x.globalCompositeOperation = "source-over";
    return c;
  }

  function extractColors(img) {
    const c = el("canvas"); c.width = 20; c.height = 20;
    const x = c.getContext("2d"); x.drawImage(img, 0, 0, 20, 20);
    const d = x.getImageData(0, 0, 20, 20).data;
    const band = (y0, y1) => { let r = 0, g = 0, b = 0, n = 0; for (let y = y0; y < y1; y++) for (let xx = 0; xx < 20; xx++) { const i = (y * 20 + xx) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } return [r / n, g / n, b / n]; };
    const top = band(0, 10), bot = band(10, 20);
    const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
    const scale = (a, f) => a.map((v) => Math.max(0, Math.min(255, Math.round(v * f))));
    const rgb = (a) => "rgb(" + a.map(Math.round).join(",") + ")";
    return {
      top: scale(top, 1), bot: scale(bot, 1),
      topD: scale(top, 0.55), botD: scale(bot, 0.5), mid: mix(top, bot, 0.5),
      rgb,
    };
  }

  function gradientCard(stampCanvas, stamp, spec) {
    const W = 1080, H = 1440;
    const c = el("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    let g;
    if (spec.type === "radial") { g = x.createRadialGradient(W * 0.5, H * 0.42, 0, W * 0.5, H * 0.5, Math.max(W, H) * 0.78); }
    else { const a = (spec.angle || 150) * Math.PI / 180, dx = Math.cos(a) * W, dy = Math.sin(a) * H; g = x.createLinearGradient(W / 2 - dx / 2, H / 2 - dy / 2, W / 2 + dx / 2, H / 2 + dy / 2); }
    g.addColorStop(0, spec.a); g.addColorStop(1, spec.b);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // subtle vignette
    const v = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.18)");
    x.fillStyle = v; x.fillRect(0, 0, W, H);
    // stamp
    const sw = W * 0.58, sh = sw * (stampCanvas.height / stampCanvas.width);
    const sx = (W - sw) / 2, sy = (H - sh) / 2 - 70;
    x.save(); x.shadowColor = "rgba(0,0,0,.4)"; x.shadowBlur = 46; x.shadowOffsetY = 26;
    x.drawImage(stampCanvas, sx, sy, sw, sh); x.restore();
    // text
    x.textBaseline = "alphabetic";
    x.fillStyle = "rgba(255,255,255,.96)"; x.font = "700 46px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    x.fillText(stamp.name || "Untitled", 76, H - 96);
    x.fillStyle = "rgba(255,255,255,.72)"; x.font = "400 32px -apple-system, sans-serif";
    x.fillText(fmtDate(stamp.createdAt), 76, H - 52);
    x.textAlign = "right"; x.fillStyle = "rgba(255,255,255,.9)"; x.font = "700 34px -apple-system, sans-serif";
    x.fillText("Pookie Memo", W - 76, H - 66); x.textAlign = "left";
    return c;
  }

  async function buildVariants(stamp) {
    const img = await loadImage(stamp.image);
    const w = img.naturalWidth, h = img.naturalHeight;
    const stampC = perforate(img, w, h);
    const col = extractColors(img);
    const R = col.rgb;
    return [
      { name: "Stamp", stampOnly: true, canvas: stampC },
      { name: "Gradient", canvas: gradientCard(stampC, stamp, { type: "linear", angle: 150, a: R(col.top), b: R(col.botD) }) },
      { name: "Glow", canvas: gradientCard(stampC, stamp, { type: "radial", a: R(col.mid), b: R(col.topD) }) },
      { name: "Dusk", canvas: gradientCard(stampC, stamp, { type: "linear", angle: 210, a: R(col.botD), b: R(col.topD) }) },
    ];
  }

  function canvasToBlob(canvas) { return new Promise((r) => canvas.toBlob(r, "image/png")); }

  const Share = {
    async open(stamp) {
      const root = el("section", "share-screen");
      document.body.appendChild(root);
      const onKey = (e) => { if (e.key === "Escape") close(); };
      function close() { document.removeEventListener("keydown", onKey); root.remove(); }
      document.addEventListener("keydown", onKey);

      const head = el("div", "share-head");
      const title = el("div", "t", "Share");
      const closeBtn = el("button", "share-x", ICON.close);
      closeBtn.addEventListener("click", close);
      head.append(title, closeBtn);

      const carousel = el("div", "share-carousel");
      const dots = el("div", "share-dots");
      const actions = el("div", "share-actions");
      root.append(head, carousel, dots, actions);

      carousel.innerHTML = '<div class="share-loading">Preparing…</div>';
      let variants;
      try { variants = await buildVariants(stamp); }
      catch (e) { carousel.innerHTML = '<div class="share-loading">Couldn\'t load the image.</div>'; return; }

      carousel.innerHTML = "";
      variants.forEach((v) => {
        const slide = el("div", "share-slide" + (v.stampOnly ? " stamp-only" : ""));
        v.canvas.style.width = ""; // let CSS size it
        slide.appendChild(v.canvas);
        carousel.appendChild(slide);
        const dot = el("i"); dots.appendChild(dot);
      });

      let idx = 0;
      const setActive = (i) => { idx = i; [...dots.children].forEach((d, j) => d.classList.toggle("on", j === i)); };
      setActive(0);
      carousel.addEventListener("scroll", () => {
        const i = Math.round(carousel.scrollLeft / carousel.clientWidth);
        if (i !== idx) setActive(i);
      });

      // actions
      const current = () => variants[idx];
      const fileName = () => (stamp.name || "pookie-memo").replace(/[^\w-]+/g, "_") + (current().stampOnly ? "-stamp" : "-card") + ".png";

      const saveBtn = el("button", "sa-min", '<span class="ic">' + ICON.save + "</span>Save");
      saveBtn.addEventListener("click", async () => {
        const blob = await canvasToBlob(current().canvas);
        const a = el("a"); a.href = URL.createObjectURL(blob); a.download = fileName();
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      });
      const copyBtn = el("button", "sa-min", '<span class="ic">' + ICON.copy + "</span>Copy");
      copyBtn.addEventListener("click", async () => {
        try {
          const blob = await canvasToBlob(current().canvas);
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          flash(copyBtn, "Copied");
        } catch (e) { flash(copyBtn, "Can't copy"); }
      });
      const shareBtn = el("button", "sa-share", ICON.share + "<span>Share</span>");
      shareBtn.addEventListener("click", async () => {
        try {
          const blob = await canvasToBlob(current().canvas);
          const file = new File([blob], fileName(), { type: "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: stamp.name || "A Pookie Memo memory" }); return; }
          if (navigator.share) { await navigator.share({ title: stamp.name || "A Pookie Memo memory" }); return; }
          saveBtn.click();
        } catch (e) { if (!(e && e.name === "AbortError")) saveBtn.click(); }
      });
      actions.append(saveBtn, copyBtn, shareBtn);
    },
  };

  function flash(btn, text) {
    const label = btn.childNodes[btn.childNodes.length - 1];
    const prev = label.textContent; label.textContent = text;
    setTimeout(() => { label.textContent = prev; }, 1200);
  }

  global.Share = Share;
})(window);
