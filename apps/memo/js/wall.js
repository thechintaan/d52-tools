/* Pookie Memo — Memory Wall (new tab). Renders collection/week groups as a
   scattered pile of mat cards. Pure vanilla JS so it runs under MV3 CSP. */
(function () {
  const wall = document.getElementById("wall");
  const empty = document.getElementById("empty");
  const viewToggle = document.getElementById("viewToggle");
  const addBtn = document.getElementById("addBtn");
  const globeBtn = document.getElementById("globeBtn");

  const FAN_MAX = 5;

  // Muted cutting-mat tones — each collection keeps its own, stable by key.
  const MAT_COLORS = [
    "#c9b489", // kraft
    "#93a488", // sage
    "#8f9cb1", // slate blue
    "#c39a82", // terracotta
    "#afa96a", // olive
    "#bf9fa8", // dusty rose
    "#84a7a1", // teal
    "#c7a56a", // amber
    "#a39bb0", // muted lilac
  ];

  const state = { view: "collection", groups: [] };

  // --- deterministic per-key jitter so a card doesn't jump on every render ---
  function hash(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return () => {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return ((h ^= h >>> 16) >>> 0) / 4294967296;
    };
  }

  function stampEl(s) {
    const wrap = document.createElement("div");
    wrap.className = "stamp";
    const img = document.createElement("img");
    img.src = s.image;
    img.alt = s.name || "";
    wrap.appendChild(img);
    return wrap;
  }

  function cardEl(group) {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.key = group.key;
    card.style.setProperty("--mat", group._mat || MAT_COLORS[0]);

    const plate = document.createElement("div");
    plate.className = "plate";
    plate.textContent = group.label;

    const count = document.createElement("div");
    count.className = "count";
    count.textContent = group.stamps.length;

    const fan = document.createElement("div");
    fan.className = "fan";
    const shown = group.stamps.slice(0, FAN_MAX);
    const rnd = hash(group.key + "fan");
    shown.forEach((s) => {
      const el = stampEl(s);
      el.style.transform = "rotate(" + (rnd() * 8 - 4).toFixed(2) + "deg)";
      fan.appendChild(el);
    });
    const extra = group.stamps.length - shown.length;
    if (extra > 0) {
      const more = document.createElement("div");
      more.className = "more";
      more.textContent = "+" + extra;
      fan.appendChild(more);
    }

    card.append(plate, count, fan);
    card.addEventListener("click", () => openCollection(group));
    return card;
  }

  // Collection view: each collection is a book whose cover uses its own theme.
  function bookEl(group) {
    const t = THEMES[themeIdFor(group.key, group._meta)];
    const book = document.createElement("article");
    book.className = "book";
    book.dataset.key = group.key;
    book.style.setProperty("--jbg", t.bg);
    book.style.setProperty("--jline", t.line);
    book.style.setProperty("--jink", t.ink);
    book.style.setProperty("--jpanel", t.panel);
    book.appendChild(mk("div", "book-spine"));
    const meta = group._meta || {};
    // a chosen cover wins; otherwise the newest stamp ("keep the binding sane" default)
    const s0 = (meta.coverStamp && group.stamps.find((s) => s.id === meta.coverStamp)) || group.stamps[0];
    if (s0) {
      const holder = mk("div", "book-stamp");
      const st = stampEl(s0); st.classList.add("jstamp"); st.style.aspectRatio = s0.aspectRatio || "3 / 4";
      holder.appendChild(st);
      holder.appendChild(mk("span", "book-pin")); // pushpin holding the stamp
      book.appendChild(holder);
    }
    book.appendChild(mk("div", "book-shine"));
    const label = mk("div", "book-label");
    label.appendChild(mk("div", "book-title", group.label));
    if (meta.description) label.appendChild(mk("div", "book-desc", meta.description));
    book.appendChild(label);
    book.addEventListener("click", () => openCollection(group));
    return book;
  }

  function render() {
    wall.innerHTML = "";
    empty.hidden = state.groups.length > 0;
    if (state.view === "collection") {
      wall.classList.add("shelf");
      state.groups.forEach((g) => wall.appendChild(bookEl(g)));
      return;
    }
    wall.classList.remove("shelf");
    // Week view: unchanged mat cards, with stable per-group colours.
    const order = state.groups.map((g) => g.key).sort();
    state.groups.forEach((g) => {
      g._mat = MAT_COLORS[order.indexOf(g.key) % MAT_COLORS.length];
      wall.appendChild(cardEl(g));
    });
  }

  async function load() {
    state.groups =
      state.view === "collection" ? await Store.byCollection() : await Store.byWeek();
    if (state.view === "collection") {
      for (const g of state.groups) g._meta = await Store.getCollectionMeta(g.key);
    }
    render();
    renderWeekStrip();
  }

  // The persistent white booklet at the top — this calendar week's memos.
  // Present in both Collection and Weekly views.
  async function renderWeekStrip() {
    const host = document.getElementById("weekstrip");
    if (!host) return;
    const all = await Store.all();
    const now = new Date();
    const dow = (now.getDay() + 6) % 7; // Monday = 0
    const monday = new Date(now); monday.setHours(0, 0, 0, 0); monday.setDate(now.getDate() - dow);
    const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6); sunday.setHours(23, 59, 59, 999);
    const mine = all
      .filter((s) => { const d = new Date(s.createdAt); return d >= monday && d <= sunday; })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const day = (d) => d.getDate();
    const mon = (d) => d.toLocaleDateString(undefined, { month: "short" }).toUpperCase();
    const range = monday.getMonth() === sunday.getMonth()
      ? day(monday) + "–" + day(sunday) + " " + mon(sunday)
      : day(monday) + " " + mon(monday) + " – " + day(sunday) + " " + mon(sunday);

    host.innerHTML = "";
    const top = mk("div", "ws-top");
    top.append(mk("span", "ws-range", range),
               mk("span", "ws-count", mine.length + (mine.length === 1 ? " MEMO" : " MEMOS")));
    const strip = mk("div", "ws-strip");
    if (!mine.length) {
      strip.appendChild(mk("div", "ws-empty", "No memos punched this week yet."));
    } else {
      mine.forEach((s) => {
        const st = stampEl(s);
        if (s.aspectRatio) st.style.setProperty("--ar", s.aspectRatio);
        st.addEventListener("click", () => openDetail(s, s.collection));
        strip.appendChild(st);
      });
    }
    const bot = mk("div", "ws-bot");
    bot.append(mk("span", null, "©" + now.getFullYear()), mk("span", null, "POOKIE"));
    host.append(top, strip, bot);
  }

  // --- interactions ---
  viewToggle.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-view]");
    if (!btn || btn.dataset.view === state.view) return;
    [...viewToggle.children].forEach((b) => b.classList.toggle("active", b === btn));
    state.view = btn.dataset.view;
    load();
  });

  // Globe is a launcher (like Capture/BatchCapture), not a wall view mode —
  // it never touches state.view or gets the toggle's .active styling.
  globeBtn.addEventListener("click", () => Globe.open());

  addBtn.addEventListener("click", () => {
    openAddChooser("", load);
  });

  // Punch a single stamp, or add several photos at once — same entry point
  // from the home header and from inside a collection.
  function openAddChooser(prefillCollection, onSaved) {
    const ov = mk("div", "jmodal");
    const box = mk("div", "jmodal-box");
    box.appendChild(mk("div", "jmodal-t", "Add memos"));
    const list = mk("div", "jopts");
    const single = mk("button", "jopt");
    single.innerHTML = "<b>Punch a stamp</b><span>Camera or one photo, positioned by hand</span>";
    single.addEventListener("click", () => { ov.remove(); Capture.open(prefillCollection, onSaved); });
    const batch = mk("button", "jopt");
    batch.innerHTML = "<b>Add multiple photos</b><span>Pick several at once — auto-cropped, quick review</span>";
    batch.addEventListener("click", () => { ov.remove(); BatchCapture.open(prefillCollection, onSaved); });
    list.append(single, batch);
    box.appendChild(list);
    const cancel = mk("button", "jmodal-x ghost", "Cancel");
    cancel.addEventListener("click", () => ov.remove());
    box.appendChild(cancel);
    ov.appendChild(box);
    ov.addEventListener("click", (e) => { if (e.target === ov) ov.remove(); });
    document.body.appendChild(ov);
  }

  // Small text-input modal → resolves to the trimmed value or null (cancel).
  function textPrompt(opts) {
    const o = opts || {};
    return new Promise((resolve) => {
      const ov = mk("div", "jmodal");
      const box = mk("div", "jmodal-box");
      box.appendChild(mk("div", "jmodal-t", o.title || "Enter a name"));
      const input = mk("input", "jinput");
      input.type = "text"; input.value = o.value || ""; input.placeholder = o.placeholder || "";
      box.appendChild(input);
      const row = mk("div", "jmodal-actions");
      const cancel = mk("button", "jmodal-x ghost", "Cancel");
      const ok = mk("button", "jmodal-x", o.submit || "Save");
      row.append(cancel, ok); box.appendChild(row);
      ov.appendChild(box);
      const done = (v) => { ov.remove(); resolve(v); };
      ok.addEventListener("click", () => done(input.value.trim() || null));
      cancel.addEventListener("click", () => done(null));
      ov.addEventListener("click", (e) => { if (e.target === ov) done(null); });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); done(input.value.trim() || null); }
        else if (e.key === "Escape") { e.preventDefault(); done(null); }
      });
      document.body.appendChild(ov);
      setTimeout(() => { input.focus(); input.select(); }, 30);
    });
  }

  const newCollBtn = document.getElementById("newCollBtn");
  newCollBtn.addEventListener("click", async () => {
    const name = await textPrompt({ title: "New collection", placeholder: "Collection name", submit: "Create" });
    if (!name) return;
    const created = await Store.createCollection(name);
    if (state.view !== "collection") {
      state.view = "collection";
      [...viewToggle.children].forEach((b) => b.classList.toggle("active", b.dataset.view === "collection"));
    }
    await load();
    const g = await groupByKey(created);
    if (g) openCollection(g);
  });

  // --- toast (with optional Undo action) ---
  let _toastTimer;
  function toast(msg, actionLabel, actionFn, ms) {
    clearTimeout(_toastTimer);
    let el = document.getElementById("toast");
    if (!el) { el = mk("div", "toast"); el.id = "toast"; document.body.appendChild(el); }
    el.innerHTML = "";
    el.appendChild(mk("span", "toast-msg", msg));
    if (actionLabel && actionFn) {
      const b = mk("button", "toast-act", actionLabel);
      b.addEventListener("click", () => { clearTimeout(_toastTimer); hideToast(); actionFn(); });
      el.appendChild(b);
    }
    // force reflow so the transition runs even on rapid re-toasts
    void el.offsetWidth;
    el.classList.add("show");
    _toastTimer = setTimeout(hideToast, ms || (actionFn ? 6000 : 2600));
  }
  function hideToast() { const el = document.getElementById("toast"); if (el) el.classList.remove("show"); }

  // --- data & backup ---
  const dataBtn = document.getElementById("dataBtn");
  if (dataBtn) dataBtn.addEventListener("click", openDataModal);

  function openDataModal() {
    const ov = mk("div", "jmodal");
    const box = mk("div", "jmodal-box");
    box.appendChild(mk("div", "jmodal-t", "Data & backup"));
    box.appendChild(mk("div", "jmodal-p", "Your memos live on this device only. Export a backup to keep them safe, or restore one on a new machine."));
    const list = mk("div", "jopts");
    const exp = mk("button", "jopt"); exp.innerHTML = "<b>Export backup</b><span>Download every memo + image as one file</span>";
    exp.addEventListener("click", () => { ov.remove(); exportBackup(); });
    const imp = mk("button", "jopt"); imp.innerHTML = "<b>Import backup</b><span>Restore memos from a backup file (merges)</span>";
    imp.addEventListener("click", () => { ov.remove(); importBackup(); });
    list.append(exp, imp); box.appendChild(list);
    const close = mk("button", "jmodal-x ghost", "Close");
    close.addEventListener("click", () => ov.remove()); box.appendChild(close);
    ov.appendChild(box);
    ov.addEventListener("click", (e) => { if (e.target === ov) ov.remove(); });
    document.body.appendChild(ov);
  }

  async function exportBackup() {
    try {
      const data = await Store.exportAll();
      const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "pookie-memo-backup-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast("Backup downloaded · " + data.stamps.length + " memos");
    } catch (e) {
      toast("Export failed: " + (e.message || "unknown error"));
    }
  }

  function importBackup() {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = "application/json,.json";
    inp.addEventListener("change", async () => {
      const file = inp.files && inp.files[0];
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        const n = await Store.importAll(data, { merge: true });
        await load();
        toast("Restored · " + n + " memos on the wall");
      } catch (e) {
        toast("Import failed: " + (e.message || "invalid file"));
      }
    });
    inp.click();
  }

  // ---------------- full-screen screens ----------------
  const screenCollection = document.getElementById("screen-collection");
  const screenDetail = document.getElementById("screen-detail");

  const ICON = {
    back: '<path d="M15 18l-6-6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    download: '<path d="M12 3v11m0 0l-4-4m4 4l4-4M5 20h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    share: '<path d="M12 15V4m0 0L8.5 7.5M12 4l3.5 3.5M6 11H5a1 1 0 00-1 1v7a1 1 0 001 1h14a1 1 0 001-1v-7a1 1 0 00-1-1h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    trash: '<path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    move: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v7a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v5m0 0l-2-2m2 2l2-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    external: '<path d="M14 4h6v6M20 4L10 14M9 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  };
  const icon = (name) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[name] + "</svg>";

  function iconBtn(name, label, cls) {
    const b = document.createElement("button");
    b.className = "iconbtn" + (cls ? " " + cls : "");
    b.innerHTML = icon(name);
    b.title = label;
    b.setAttribute("aria-label", label);
    return b;
  }

  function fmtDate(iso) {
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        weekday: "long", year: "numeric", month: "long", day: "numeric",
      });
    } catch (e) { return ""; }
  }

  // Postmark "back" of a stamp — generated from its own timestamp + collection.
  function buildPostmark(stamp) {
    const d = new Date(stamp.createdAt);
    const p = (n) => String(n).padStart(2, "0");
    const date = d.getFullYear() + "." + p(d.getMonth() + 1) + "." + p(d.getDate());
    const time = p(d.getHours()) + ":" + p(d.getMinutes());
    const town = (stamp.collection || "Pookie Memo").toUpperCase().slice(0, 22);
    const ink = "#9a8a6e";
    const cx = 150, cy = 186, R = 74, Ri = 60;
    const wave = (y) => {
      let s = "";
      for (let x = 8; x <= 292; x += 4) {
        const yy = (y + 3.2 * Math.sin(x / 26 * 2 * Math.PI)).toFixed(1);
        s += (x === 8 ? "M" : "L") + x + " " + yy + " ";
      }
      return s;
    };
    let waves = "";
    [-36, -13, 12, 35].forEach((off) => {
      waves += '<path d="' + wave(cy + off) + '" fill="none" stroke="' + ink +
        '" stroke-width="2.2" stroke-linecap="round" opacity="0.7"/>';
    });
    const arcR = R - 10;
    const arc = "M " + (cx - arcR) + " " + cy + " A " + arcR + " " + arcR + " 0 0 1 " + (cx + arcR) + " " + cy;
    return (
      '<svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" font-family="ui-monospace, Menlo, monospace">' +
      '<defs>' +
        '<pattern id="pmhatch" width="9" height="9" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">' +
          '<line x1="0" y1="0" x2="0" y2="9" stroke="#e6d6ba" stroke-width="1"/></pattern>' +
        '<path id="pmarc" d="' + arc + '"/>' +
      '</defs>' +
      '<rect width="300" height="400" fill="url(#pmhatch)" opacity="0.55"/>' +
      '<g>' + waves + '</g>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="#f1e7d4"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + ink + '" stroke-width="2.4"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + Ri + '" fill="none" stroke="' + ink + '" stroke-width="1.4"/>' +
      '<text fill="' + ink + '" font-size="12.5" font-weight="700" letter-spacing="2.5" text-anchor="middle">' +
        '<textPath href="#pmarc" startOffset="50%">' + town + '</textPath></text>' +
      '<text x="' + cx + '" y="' + (cy - 3) + '" text-anchor="middle" fill="' + ink + '" font-size="22" font-weight="700" letter-spacing="1">' + date + '</text>' +
      '<line x1="' + (cx - 42) + '" y1="' + (cy + 7) + '" x2="' + (cx + 42) + '" y2="' + (cy + 7) + '" stroke="' + ink + '" stroke-width="1.6"/>' +
      '<text x="' + cx + '" y="' + (cy + 29) + '" text-anchor="middle" fill="' + ink + '" font-size="20" font-weight="700" letter-spacing="3">' + time + '</text>' +
      '</svg>'
    );
  }

  function flipCard(stamp) {
    const flip = document.createElement("div");
    flip.className = "flip";
    flip.style.aspectRatio = stamp.aspectRatio || "3 / 4";
    const flipper = document.createElement("div");
    flipper.className = "flipper";
    const front = document.createElement("div");
    front.className = "face front";
    const img = document.createElement("img");
    img.src = stamp.image;
    img.alt = stamp.name || "";
    front.appendChild(img);
    const back = document.createElement("div");
    back.className = "face back";
    back.innerHTML = buildPostmark(stamp);
    flipper.append(front, back);
    flip.appendChild(flipper);
    flip.addEventListener("click", () => flip.classList.toggle("flipped"));
    return flip;
  }

  async function groupByKey(key) {
    const groups =
      state.view === "collection" ? await Store.byCollection() : await Store.byWeek();
    return groups.find((g) => g.key === key) || null;
  }

  // --- collection ---
  const THEMES = {
    mint:   { bg: "#d9ece9", line: "#f14716", ink: "#f14716", panel: "#ffffff", label: "Mint" },
    ink:    { bg: "#f2ecdd", line: "#2a2620", ink: "#2a2620", panel: "#ffffff", label: "Ink" },
    blush:  { bg: "#f1dde3", line: "#8a3b5e", ink: "#8a3b5e", panel: "#ffffff", label: "Blush" },
    forest: { bg: "#e8e6d0", line: "#2f6b4f", ink: "#2f6b4f", panel: "#ffffff", label: "Forest" },
    slate:  { bg: "#dfe6ec", line: "#39597e", ink: "#39597e", panel: "#ffffff", label: "Slate" },
  };
  const THEME_KEYS = Object.keys(THEMES);
  // Each collection owns its theme. A saved choice (meta.theme) wins; otherwise a
  // deterministic pseudo-random theme keyed off the collection name — so the same
  // collection always gets the same cover ("keep the binding sane"), but different
  // collections spread across the palette.
  function themeIdFor(key, meta) {
    if (meta && meta.theme && THEMES[meta.theme]) return meta.theme;
    return THEME_KEYS[Math.floor(hash(key + "|theme")() * THEME_KEYS.length)];
  }
  function mk(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function fmtShort(d) { try { return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" }); } catch (e) { return ""; } }
  function slotsFor(n, cols) {
    const s = []; for (let c = 3; c <= cols; c++) s.push([2, c]);
    let r = 3; while (s.length < n) { for (let c = 1; c <= cols; c++) s.push([r, c]); r++; }
    return s;
  }

  let _currentColl = null;
  let _reelNav = null; // { prev, next } while the detail reel is open with siblings
  async function openCollection(group) {
    const meta = await Store.getCollectionMeta(group.key);
    group._meta = meta; // keep the home book in sync with what we render here
    const themeId = themeIdFor(group.key, meta);
    _currentColl = { group, meta, themeId };
    renderCollection(group, meta, themeId);
  }


  function renderCollection(group, meta, themeId) {
    const t = THEMES[themeId];
    screenCollection.innerHTML = "";
    const page = mk("div", "jpage");
    page.style.setProperty("--jbg", t.bg);
    page.style.setProperty("--jline", t.line);
    page.style.setProperty("--jink", t.ink);
    page.style.setProperty("--jpanel", t.panel);

    // responsive columns — target ~240px cells like the design, min 5 (header needs it), max 8
    const width = window.innerWidth || screenCollection.clientWidth || 1280;
    const gridW = Math.max(320, width - 90);
    const cols = Math.max(5, Math.min(8, Math.round(gridW / 240)));
    const cellH = Math.round((gridW / cols) * 0.92);
    const grid = mk("div", "jgrid");
    grid.style.setProperty("--cols", cols);
    grid.style.gridTemplateRows = "76px";
    grid.style.gridAutoRows = cellH + "px";

    const back = mk("button", "jback"); back.innerHTML = icon("back");
    back.addEventListener("click", closeCollection);
    page.appendChild(back);

    const title = mk("div", "jtitle");
    title.style.gridArea = "1 / 1 / 3 / 3";
    const name = mk("div", "jname", group.label);
    name.contentEditable = "true";
    name.spellcheck = false;
    name.title = "Click to rename";
    name.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); name.blur(); } });
    name.addEventListener("blur", async () => {
      const next = name.textContent.trim();
      if (!next || next === group.key) { name.textContent = group.label; return; }
      const finalName = await Store.renameCollection(group.key, next);
      await load(); // refresh the home books
      const g = await groupByKey(finalName);
      if (g) openCollection(g);
    });
    const desc = mk("textarea", "jdesc"); desc.placeholder = "a short description…"; desc.value = meta.description || "";
    desc.addEventListener("change", () => Store.setCollectionMeta(group.key, { description: desc.value.trim() }));
    const date = mk("div", "jdate", group.stamps.length + " stamps · " + fmtShort(new Date()));
    const links = mk("div", "jtitle-links");
    const coverBtn = mk("button", "jcoverbtn", "Choose cover stamp");
    coverBtn.addEventListener("click", () => openCoverPicker(group, meta));
    const delColl = mk("button", "jdelcoll", "Delete collection");
    delColl.addEventListener("click", () => openDeleteCollection(group));
    links.append(coverBtn, delColl);
    title.append(name, desc, date, links);

    const action = (label, col, fn) => { const b = mk("button", "jaction", label); b.style.gridArea = "1 / " + col + " / 2 / " + (col + 1); b.addEventListener("click", fn); return b; };
    const aAdd = action("Add Stamp", cols - 2, () => openAddChooser(group.key, async () => { await load(); const g = await groupByKey(group.key); if (g && g.stamps.length) openCollection(g); }));
    const aTheme = action("Theme", cols - 1, () => openThemePicker(group, meta, themeId));
    const aDl = action("Download", cols, () => openDownload(group, meta, themeId, cols));
    grid.append(title, aAdd, aTheme, aDl);
    for (let c = 3; c <= cols - 3; c++) { const e = mk("div", "jcell"); e.style.gridArea = "1 / " + c + " / 2 / " + (c + 1); grid.appendChild(e); }

    const slots = slotsFor(group.stamps.length, cols);
    group.stamps.forEach((s, i) => {
      const [rr, cc] = slots[i];
      const cell = mk("div", "jcell"); cell.style.gridArea = rr + " / " + cc + " / " + (rr + 1) + " / " + (cc + 1);
      const st = stampEl(s); st.classList.add("jstamp"); st.style.aspectRatio = s.aspectRatio || "3 / 4";
      st.addEventListener("click", () => openDetail(s, group.key));
      cell.appendChild(st); grid.appendChild(cell);
    });
    for (let i = group.stamps.length; i < slots.length; i++) { const [rr, cc] = slots[i]; const cell = mk("div", "jcell"); cell.style.gridArea = rr + " / " + cc + " / " + (rr + 1) + " / " + (cc + 1); grid.appendChild(cell); }

    page.appendChild(grid);
    screenCollection.appendChild(page);
    screenCollection.scrollTop = 0;
    screenCollection.hidden = false;
  }

  function openThemePicker(group, meta, themeId) {
    const ov = mk("div", "jmodal");
    const box = mk("div", "jmodal-box");
    box.appendChild(mk("div", "jmodal-t", "Theme"));
    const row = mk("div", "jthemes");
    Object.keys(THEMES).forEach((id) => {
      const th = THEMES[id];
      const sw = mk("button", "jsw" + (id === themeId ? " on" : ""));
      sw.style.background = th.bg; sw.style.setProperty("--sw", th.line);
      sw.title = th.label;
      sw.addEventListener("click", async () => {
        await Store.setCollectionMeta(group.key, { theme: id }); ov.remove();
        meta.theme = id;
        group._meta = Object.assign({}, group._meta, { theme: id });
        if (_currentColl) _currentColl.themeId = id;
        renderCollection(group, meta, id);
      });
      row.appendChild(sw);
    });
    box.appendChild(row);
    const close = mk("button", "jmodal-x", "Done"); close.addEventListener("click", () => ov.remove()); box.appendChild(close);
    ov.appendChild(box); ov.addEventListener("click", (e) => { if (e.target === ov) ov.remove(); });
    screenCollection.appendChild(ov);
  }

  // Pick which stamp is pinned on this collection's book cover (home shelf).
  function openCoverPicker(group, meta) {
    const ov = mk("div", "jmodal");
    const box = mk("div", "jmodal-box");
    box.appendChild(mk("div", "jmodal-t", "Cover stamp"));
    box.appendChild(mk("div", "jmodal-p", "Pick which stamp shows pinned on this collection's book cover."));
    const grid = mk("div", "jcover-grid");
    group.stamps.forEach((s) => {
      const b = mk("button", "jcover-pick" + (meta.coverStamp === s.id ? " on" : ""));
      const st = stampEl(s); st.style.aspectRatio = s.aspectRatio || "3 / 4";
      b.appendChild(st);
      b.addEventListener("click", async () => {
        await Store.setCollectionMeta(group.key, { coverStamp: s.id });
        meta.coverStamp = s.id;
        group._meta = Object.assign({}, group._meta, { coverStamp: s.id });
        ov.remove();
        render(); // refresh the home book immediately
      });
      grid.appendChild(b);
    });
    box.appendChild(grid);
    if (meta.coverStamp) {
      const resetWrap = mk("div", "jopts");
      const reset = mk("button", "jopt");
      reset.innerHTML = "<b>Use most recent</b><span>Automatically show the newest stamp</span>";
      reset.addEventListener("click", async () => {
        await Store.setCollectionMeta(group.key, { coverStamp: null });
        delete meta.coverStamp;
        group._meta = Object.assign({}, group._meta);
        delete group._meta.coverStamp;
        ov.remove();
        render();
      });
      resetWrap.appendChild(reset);
      box.appendChild(resetWrap);
    }
    const close = mk("button", "jmodal-x ghost", "Cancel");
    close.addEventListener("click", () => ov.remove());
    box.appendChild(close);
    ov.appendChild(box); ov.addEventListener("click", (e) => { if (e.target === ov) ov.remove(); });
    screenCollection.appendChild(ov);
  }

  function openDownload(group, meta, themeId, cols) {
    const ov = mk("div", "jmodal");
    const box = mk("div", "jmodal-box");
    box.appendChild(mk("div", "jmodal-t", "Download"));
    const opt = (label, sub, fn, off) => { const b = mk("button", "jopt" + (off ? " off" : "")); b.innerHTML = "<b></b><span></span>"; b.querySelector("b").textContent = label; b.querySelector("span").textContent = sub; if (!off && fn) b.addEventListener("click", fn); return b; };
    const list = mk("div", "jopts");
    list.appendChild(opt("PNG image", "The whole sheet, high-res", () => exportImage(group, meta, themeId, cols, "png", ov)));
    list.appendChild(opt("JPG image", "The whole sheet", () => exportImage(group, meta, themeId, cols, "jpg", ov)));
    list.appendChild(opt("PDF · A4", "Print-ready, 210×297mm", () => exportPdf(group, meta, themeId, cols, "a4", ov)));
    list.appendChild(opt("PDF · Letter", "Print-ready — coming soon", null, true));
    list.appendChild(opt("PDF · Square", "coming soon", null, true));
    box.appendChild(list);
    const close = mk("button", "jmodal-x", "Close"); close.addEventListener("click", () => ov.remove()); box.appendChild(close);
    ov.appendChild(box); ov.addEventListener("click", (e) => { if (e.target === ov) ov.remove(); });
    screenCollection.appendChild(ov);
  }

  function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
  function perforateC(src, w, h) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"); x.drawImage(src, 0, 0, w, h);
    const r = Math.max(6, Math.min(w, h) * 0.024), g = r * 2.3;
    x.globalCompositeOperation = "destination-out";
    const hole = (cx, cy) => { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
    for (let px = g / 2; px < w; px += g) { hole(px, 0); hole(px, h); }
    for (let py = g / 2; py < h; py += g) { hole(0, py); hole(w, py); }
    x.globalCompositeOperation = "source-over"; return c;
  }
  function wrapText(x, text, ox, oy, maxW, lh) { const words = (text || "").split(/\s+/); let line = "", y = oy; for (const w of words) { const test = line ? line + " " + w : w; if (x.measureText(test).width > maxW && line) { x.fillText(line, ox, y); line = w; y += lh; } else line = test; } if (line) x.fillText(line, ox, y); }

  async function renderCollectionCanvas(group, meta, t, cols) {
    const cw = 320, ch = Math.round(cw * 0.92), hh = 150, gap = 4, pad = 46;
    const slots = slotsFor(group.stamps.length, cols);
    const rows = slots.length ? slots[slots.length - 1][0] : 2;
    const W = pad * 2 + cols * cw + (cols - 1) * gap;
    const H = pad * 2 + hh + gap + (rows - 1) * (ch + gap);
    const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
    const x = canvas.getContext("2d");
    x.fillStyle = t.line; x.fillRect(0, 0, W, H);
    const cellRect = (rr, cc) => { const cx = pad + (cc - 1) * (cw + gap); const cy = rr === 1 ? pad : pad + hh + gap + (rr - 2) * (ch + gap); return { cx, cy, w: cw, h: rr === 1 ? hh : ch }; };
    // cell backgrounds
    x.fillStyle = t.bg;
    for (let rr = 1; rr <= rows; rr++) for (let cc = 1; cc <= cols; cc++) { if (rr <= 2 && cc <= 2) continue; const R = cellRect(rr, cc); x.fillRect(R.cx, R.cy, R.w, R.h); }
    // title panel
    const R0 = cellRect(1, 1); const pw = cw * 2 + gap, ph = hh + gap + ch;
    x.fillStyle = t.panel; x.fillRect(R0.cx, R0.cy, pw, ph);
    x.fillStyle = t.ink; x.textBaseline = "alphabetic";
    x.font = "700 52px -apple-system, BlinkMacSystemFont, sans-serif"; x.fillText((group.label || "").toLowerCase(), R0.cx + 30, R0.cy + 78);
    x.font = "500 22px ui-monospace, Menlo, monospace"; wrapText(x, (meta.description || "").toUpperCase(), R0.cx + 30, R0.cy + 118, pw - 60, 30);
    x.font = "600 16px ui-monospace, Menlo, monospace"; x.fillText((group.stamps.length + " STAMPS · " + fmtShort(new Date()).toUpperCase()), R0.cx + 30, R0.cy + ph - 32);
    // stamps
    for (let i = 0; i < group.stamps.length; i++) {
      const s = group.stamps[i]; const [rr, cc] = slots[i]; const R = cellRect(rr, cc);
      try {
        const img = await loadImg(s.image); const per = perforateC(img, img.naturalWidth, img.naturalHeight);
        const availW = R.w * 0.8, availH = R.h * 0.8, ar = per.width / per.height;
        let dw = availW, dh = dw / ar; if (dh > availH) { dh = availH; dw = dh * ar; }
        x.drawImage(per, R.cx + (R.w - dw) / 2, R.cy + (R.h - dh) / 2, dw, dh);
      } catch (e) {}
    }
    return canvas;
  }

  async function exportImage(group, meta, themeId, cols, type, ov) {
    const titleEl = ov && ov.querySelector(".jmodal-t");
    if (titleEl) titleEl.textContent = "Preparing…";
    try {
      const canvas = await renderCollectionCanvas(group, meta, THEMES[themeId], cols);
      const blob = await new Promise((res, rej) => {
        try { canvas.toBlob((b) => (b ? res(b) : rej(new Error("no blob"))), type === "jpg" ? "image/jpeg" : "image/png", 0.95); }
        catch (e) { rej(e); }
      });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = (group.label || "collection").replace(/[^\w-]+/g, "_") + "." + type;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      if (ov) ov.remove();
    } catch (e) {
      if (titleEl) titleEl.textContent = "Can’t export here";
      const list = ov && ov.querySelector(".jopts");
      if (list && !list.parentNode.querySelector(".jexport-note")) {
        const n = mk("div", "jexport-note", "Sample images block canvas export on file://. Run it via the extension or a local server — your own captured stamps export fine.");
        list.parentNode.insertBefore(n, list.nextSibling);
      }
    }
  }
  // ---- print-ready PDF export (hand-rolled, single-page image-embed) ----
  const PAGE_SIZES_MM = { a4: { w: 210, h: 297 }, letter: { w: 215.9, h: 279.4 } };

  // Composite the collection sheet onto a white page at 300dpi, centered with
  // print margins, preserving the sheet's own aspect ratio (no distortion).
  async function renderPrintCanvas(group, meta, t, cols, sizeKey) {
    const sheet = await renderCollectionCanvas(group, meta, t, cols);
    const size = PAGE_SIZES_MM[sizeKey] || PAGE_SIZES_MM.a4;
    const DPI = 300, mm2px = (v) => Math.round((v * DPI) / 25.4);
    const pageW = mm2px(size.w), pageH = mm2px(size.h), margin = mm2px(14);
    const areaW = pageW - margin * 2, areaH = pageH - margin * 2;
    const scale = Math.min(areaW / sheet.width, areaH / sheet.height);
    const dw = Math.round(sheet.width * scale), dh = Math.round(sheet.height * scale);
    const dx = Math.round((pageW - dw) / 2), dy = Math.round((pageH - dh) / 2);
    const page = document.createElement("canvas"); page.width = pageW; page.height = pageH;
    const ctx = page.getContext("2d");
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, pageW, pageH);
    ctx.drawImage(sheet, dx, dy, dw, dh);
    return page;
  }

  // Wrap a JPEG (bytes) in the smallest valid single-page PDF: one Image
  // XObject, DCTDecode (raw JPEG, no re-encoding), scaled to fill the MediaBox.
  function buildPdfFromJpeg(jpegBytes, pageWpt, pageHpt, iw, ih) {
    const enc = new TextEncoder();
    const chunks = []; let offset = 0; const at = [0];
    const push = (bytes) => { chunks.push(bytes); offset += bytes.length; };
    const pushStr = (s) => push(enc.encode(s));

    pushStr("%PDF-1.4\n");
    at[1] = offset; pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
    at[2] = offset; pushStr("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
    at[3] = offset; pushStr(
      "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pageWpt.toFixed(2) + " " + pageHpt.toFixed(2) +
      "] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n"
    );
    at[4] = offset; pushStr(
      "4 0 obj\n<< /Type /XObject /Subtype /Image /Width " + iw + " /Height " + ih +
      " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpegBytes.length + " >>\nstream\n"
    );
    push(jpegBytes); pushStr("\nendstream\nendobj\n");
    at[5] = offset;
    const content = "q " + pageWpt.toFixed(2) + " 0 0 " + pageHpt.toFixed(2) + " 0 0 cm /Im0 Do Q";
    const cbytes = enc.encode(content);
    pushStr("5 0 obj\n<< /Length " + cbytes.length + " >>\nstream\n");
    push(cbytes); pushStr("\nendstream\nendobj\n");
    const xrefAt = offset;
    let xref = "xref\n0 6\n0000000000 65535 f \n";
    for (let i = 1; i <= 5; i++) xref += String(at[i]).padStart(10, "0") + " 00000 n \n";
    pushStr(xref);
    pushStr("trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xrefAt + "\n%%EOF");

    const total = chunks.reduce((n, c) => n + c.length, 0);
    const buf = new Uint8Array(total); let p = 0;
    for (const c of chunks) { buf.set(c, p); p += c.length; }
    return new Blob([buf], { type: "application/pdf" });
  }

  async function exportPdf(group, meta, themeId, cols, sizeKey, ov) {
    const titleEl = ov && ov.querySelector(".jmodal-t");
    if (titleEl) titleEl.textContent = "Preparing…";
    try {
      const page = await renderPrintCanvas(group, meta, THEMES[themeId], cols, sizeKey);
      const jpegBlob = await new Promise((res, rej) => {
        try { page.toBlob((b) => (b ? res(b) : rej(new Error("no blob"))), "image/jpeg", 0.92); }
        catch (e) { rej(e); }
      });
      const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
      const mm = PAGE_SIZES_MM[sizeKey] || PAGE_SIZES_MM.a4;
      const ptW = (mm.w * 72) / 25.4, ptH = (mm.h * 72) / 25.4;
      const pdfBlob = buildPdfFromJpeg(jpegBytes, ptW, ptH, page.width, page.height);
      const a = document.createElement("a"); a.href = URL.createObjectURL(pdfBlob);
      a.download = (group.label || "collection").replace(/[^\w-]+/g, "_") + "_" + sizeKey + ".pdf";
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      if (ov) ov.remove();
    } catch (e) {
      if (titleEl) titleEl.textContent = "Can’t export here";
      const list = ov && ov.querySelector(".jopts");
      if (list && !list.parentNode.querySelector(".jexport-note")) {
        const n = mk("div", "jexport-note", "Sample images block canvas export on file://. Run it via the extension or a local server — your own captured stamps export fine.");
        list.parentNode.insertBefore(n, list.nextSibling);
      }
    }
  }

  function closeCollection() {
    screenCollection.hidden = true;
    screenCollection.innerHTML = "";
    render(); // reflect any theme change on the book covers
  }

  // Delete a collection — with a confirm and, for hard deletes, an Undo.
  function openDeleteCollection(group) {
    const count = group.stamps.length;
    const ov = mk("div", "jmodal");
    const box = mk("div", "jmodal-box");
    box.appendChild(mk("div", "jmodal-t", "Delete “" + group.label + "”?"));
    box.appendChild(mk("div", "jmodal-p", count
      ? "This collection holds " + count + " stamp" + (count > 1 ? "s" : "") + ". Choose what happens to them."
      : "This empty collection will be removed."));
    const list = mk("div", "jopts");
    const afterCollDelete = async () => { closeCollection(); await load(); };
    if (count) {
      const keep = mk("button", "jopt");
      keep.innerHTML = "<b>Keep the stamps</b><span>Move them to Uncategorized, then delete the collection</span>";
      keep.addEventListener("click", async () => {
        ov.remove();
        await Store.deleteCollection(group.key, { keepStamps: true });
        await afterCollDelete();
        toast("Collection deleted · stamps kept");
      });
      list.appendChild(keep);
      const del = mk("button", "jopt danger");
      del.innerHTML = "<b>Delete everything</b><span>Permanently remove the collection and its " + count + " stamps</span>";
      del.addEventListener("click", async () => {
        ov.remove();
        const backup = await Store.deleteCollection(group.key, { keepStamps: false });
        await afterCollDelete();
        toast("Collection deleted", "Undo", async () => { await Store.restoreCollection(backup); await load(); });
      });
      list.appendChild(del);
    } else {
      const del = mk("button", "jopt danger");
      del.innerHTML = "<b>Delete collection</b><span>Remove this empty collection</span>";
      del.addEventListener("click", async () => {
        ov.remove();
        await Store.deleteCollection(group.key, { keepStamps: false });
        await afterCollDelete();
        toast("Collection deleted");
      });
      list.appendChild(del);
    }
    box.appendChild(list);
    const cancel = mk("button", "jmodal-x ghost", "Cancel");
    cancel.addEventListener("click", () => ov.remove());
    box.appendChild(cancel);
    ov.appendChild(box);
    ov.addEventListener("click", (e) => { if (e.target === ov) ov.remove(); });
    document.body.appendChild(ov);
  }

  // --- detail (cinematic reel: siblings from the same group, fanned + faded) ---
  async function openDetail(stamp, groupKey) {
    screenDetail.innerHTML = "";
    const group = groupKey ? await groupByKey(groupKey) : null;
    const siblings = group && group.stamps && group.stamps.length ? group.stamps : [stamp];
    let idx = Math.max(0, siblings.findIndex((s) => s.id === stamp.id));
    let active = siblings[idx];

    const head = document.createElement("div");
    head.className = "screen-head";
    const back = iconBtn("back", "Back");
    back.addEventListener("click", closeDetail);
    const spacer = document.createElement("div");
    spacer.className = "spacer";
    const dl = iconBtn("download", "Download");
    dl.addEventListener("click", () => download(active));
    const sh = iconBtn("share", "Share");
    sh.addEventListener("click", () => Share.open(active));
    const mv = iconBtn("move", "Move to collection");
    mv.addEventListener("click", () => openMovePicker(active, groupKey));
    const del = iconBtn("trash", "Delete", "danger");
    del.addEventListener("click", () => remove(active, groupKey));
    head.append(back, spacer, mv, dl, sh, del);

    const wrap = document.createElement("div");
    wrap.className = "detail-wrap";

    const reel = document.createElement("div");
    reel.className = "reel";
    const prevBtn = mk("button", "reel-nav prev", "");
    prevBtn.innerHTML = icon("back"); prevBtn.title = "Previous"; prevBtn.setAttribute("aria-label", "Previous stamp");
    const nextBtn = mk("button", "reel-nav next", "");
    nextBtn.innerHTML = icon("back"); nextBtn.title = "Next"; nextBtn.setAttribute("aria-label", "Next stamp");
    prevBtn.addEventListener("click", () => goTo(idx - 1));
    nextBtn.addEventListener("click", () => goTo(idx + 1));
    const cards = siblings.map((s, i) => {
      const card = document.createElement("div");
      card.className = "reel-card";
      const flip = flipCard(s);
      card.appendChild(flip);
      // Capture-phase: jump to a side card instead of letting it flip.
      card.addEventListener("click", (e) => { if (i !== idx) { e.stopPropagation(); goTo(i); } }, true);
      reel.appendChild(card);
      return card;
    });
    // Nav buttons sit at the screen edges (fixed to the viewport, not the reel
    // container), so a wide-fanned reel never runs underneath them.

    const hint = document.createElement("p");
    hint.className = "flip-hint";
    const name = document.createElement("h1");
    name.className = "detail-name";
    name.contentEditable = "true";
    name.spellcheck = false;
    name.title = "Click to rename";
    name.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); name.blur(); } });
    name.addEventListener("blur", async () => {
      const next = name.textContent.trim();
      if (next === (active.name || "Untitled")) return;
      active.name = next || "Untitled";
      name.textContent = active.name;
      await Store.updateStamp(active.id, { name: active.name });
      render(); // refresh the wall/book behind this screen (cover stamp, fan labels)
    });
    const date = document.createElement("p");
    date.className = "detail-date";
    const counter = document.createElement("p");
    counter.className = "reel-counter";
    wrap.append(reel, hint, name, date, counter);
    const desc = document.createElement("p");
    desc.className = "detail-desc";
    desc.contentEditable = "true";
    desc.dataset.placeholder = "Add a note…";
    desc.title = "Click to add a note";
    desc.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); desc.blur(); } });
    desc.addEventListener("blur", async () => {
      const next = desc.textContent.trim();
      if (next === (active.description || "")) return;
      active.description = next;
      await Store.updateStamp(active.id, { description: active.description });
    });
    wrap.append(desc);

    // Optional link back to wherever this memory came from — not required,
    // just handy for "I want to go back to that thing."
    const sourceRow = document.createElement("div");
    sourceRow.className = "detail-source-row";
    const source = document.createElement("span");
    source.className = "detail-source";
    source.contentEditable = "true";
    source.spellcheck = false;
    source.dataset.placeholder = "+ Add source link";
    source.title = "Click to add or edit a source link";
    const sourceOpen = document.createElement("a");
    sourceOpen.className = "detail-source-open";
    sourceOpen.target = "_blank";
    sourceOpen.rel = "noopener noreferrer";
    sourceOpen.title = "Open source link";
    sourceOpen.innerHTML = icon("external");
    source.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); source.blur(); } });
    source.addEventListener("blur", async () => {
      let next = source.textContent.trim();
      if (next && !/^https?:\/\//i.test(next)) next = "https://" + next;
      if (next === (active.sourceUrl || "")) return;
      active.sourceUrl = next;
      source.textContent = next;
      applySourceLink();
      await Store.updateStamp(active.id, { sourceUrl: next });
    });
    sourceRow.append(source, sourceOpen);
    wrap.append(sourceRow);

    const tag = document.createElement("span");
    tag.className = "detail-tag";
    wrap.append(tag);

    function applySourceLink() {
      const has = !!(active.sourceUrl && active.sourceUrl.trim());
      sourceOpen.hidden = !has;
      if (has) sourceOpen.href = active.sourceUrl;
    }

    screenDetail.append(head, wrap, prevBtn, nextBtn);
    screenDetail.scrollTop = 0;
    screenDetail.hidden = false;

    function positionCards() {
      cards.forEach((card, i) => {
        const d = i - idx, ad = Math.min(Math.abs(d), 5);
        const scale = d === 0 ? 1.14 : Math.max(0.42, 1 - ad * 0.12); // centre card reads slightly larger
        card.style.transform = "translateX(" + (d * 150) + "px) rotateY(" + (-d * 26) + "deg) scale(" + scale + ") translate(-50%,-50%)";
        card.style.opacity = Math.max(0, 1 - ad * 0.24);
        card.style.filter = "blur(" + ad * 1.6 + "px)";
        card.style.zIndex = 100 - ad;
        card.style.pointerEvents = ad > 4 ? "none" : "auto";
        card.classList.toggle("active", d === 0);
      });
      prevBtn.disabled = idx === 0;
      nextBtn.disabled = idx === siblings.length - 1;
    }
    function renderMeta() {
      name.textContent = active.name || "Untitled";
      date.textContent = fmtDate(active.createdAt);
      desc.textContent = active.description || "";
      source.textContent = active.sourceUrl || "";
      applySourceLink();
      if (active.collection) { tag.hidden = false; tag.textContent = active.collection; } else { tag.hidden = true; }
      hint.textContent = siblings.length > 1 ? "↻ Tap to flip · ← → to browse" : "↻ Tap the stamp to flip";
      counter.hidden = siblings.length <= 1;
      counter.textContent = (idx + 1) + " / " + siblings.length;
    }
    function goTo(i) {
      i = Math.max(0, Math.min(siblings.length - 1, i));
      if (i === idx) return;
      idx = i; active = siblings[idx];
      positionCards(); renderMeta();
    }

    reel.classList.toggle("single", siblings.length <= 1);
    prevBtn.hidden = nextBtn.hidden = siblings.length <= 1;
    positionCards();
    renderMeta();
    _reelNav = siblings.length > 1 ? { prev: () => goTo(idx - 1), next: () => goTo(idx + 1) } : null;
  }
  function closeDetail() {
    _reelNav = null;
    screenDetail.hidden = true;
    screenDetail.innerHTML = "";
  }

  // Move a stamp to another collection (or a brand-new one).
  async function openMovePicker(stamp, fromKey) {
    const current = stamp.collection || "Uncategorized";
    const names = (await Store.listCollections()).filter(Boolean).sort((a, b) => a.localeCompare(b));
    const ov = mk("div", "jmodal");
    const box = mk("div", "jmodal-box");
    box.appendChild(mk("div", "jmodal-t", "Move to collection"));
    const list = mk("div", "jopts");
    names.forEach((n) => {
      const isCurrent = n === current;
      const b = mk("button", "jopt" + (isCurrent ? " off" : ""));
      b.innerHTML = "<b></b><span></span>";
      b.querySelector("b").textContent = n;
      b.querySelector("span").textContent = isCurrent ? "Current collection" : "";
      if (!isCurrent) b.addEventListener("click", async () => { ov.remove(); await moveStampTo(stamp, n, fromKey); });
      list.appendChild(b);
    });
    const nb = mk("button", "jopt");
    nb.innerHTML = "<b>+ New collection…</b><span>Create one and move here</span>";
    nb.addEventListener("click", async () => {
      ov.remove();
      const nm = await textPrompt({ title: "New collection", placeholder: "Collection name", submit: "Create & move" });
      if (!nm) return;
      await Store.createCollection(nm);
      await moveStampTo(stamp, nm, fromKey);
    });
    list.appendChild(nb);
    box.appendChild(list);
    const close = mk("button", "jmodal-x ghost", "Cancel");
    close.addEventListener("click", () => ov.remove());
    box.appendChild(close);
    ov.appendChild(box);
    ov.addEventListener("click", (e) => { if (e.target === ov) ov.remove(); });
    document.body.appendChild(ov);
  }

  async function moveStampTo(stamp, toName, fromKey) {
    await Store.setStampCollection(stamp.id, toName);
    stamp.collection = toName;
    closeDetail();
    await load(); // refresh the wall behind the screens
    const g = await groupByKey(fromKey);
    if (g && g.stamps.length) openCollection(g);
    else closeCollection();
  }

  // --- actions ---
  function download(stamp) {
    const a = document.createElement("a");
    a.href = stamp.image;
    a.download = (stamp.name || "stamp").replace(/[^\w-]+/g, "_") + ".jpg";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function share(stamp) {
    try {
      if (navigator.canShare) {
        const blob = await (await fetch(stamp.image)).blob();
        const file = new File([blob], (stamp.name || "stamp") + ".jpg", { type: blob.type });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: stamp.name || "A Pookie Memo memory" });
          return;
        }
      }
      if (navigator.share) {
        await navigator.share({ title: stamp.name || "A Pookie Memo memory", text: stamp.name || "" });
        return;
      }
    } catch (e) {
      if (e && e.name === "AbortError") return; // user cancelled
    }
    download(stamp); // fallback where Web Share isn't available
  }

  async function remove(stamp, groupKey) {
    const record = Object.assign({}, stamp); // snapshot for Undo
    if (record.imageRef) delete record.image; // blob-backed → re-resolves; URL-backed keeps its image
    await Store.remove(stamp.id);
    closeDetail();
    await load(); // refresh wall behind the screens
    const g = await groupByKey(groupKey);
    if (g && g.stamps.length) openCollection(g);
    else closeCollection();
    toast("Stamp deleted", "Undo", async () => {
      await Store.save(record); // the blob is still in IndexedDB — image re-resolves
      await load();
      const g2 = await groupByKey(groupKey);
      if (g2) openCollection(g2);
    });
  }

  // Esc closes the top-most screen; ← → browse the detail reel (but not while
  // the cursor is in an editable field — that's normal text-cursor movement).
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!screenDetail.hidden) closeDetail();
      else if (!screenCollection.hidden) closeCollection();
      return;
    }
    if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !screenDetail.hidden && _reelNav) {
      if (document.activeElement && document.activeElement.isContentEditable) return;
      e.preventDefault();
      (e.key === "ArrowLeft" ? _reelNav.prev : _reelNav.next)();
    }
  });

  // Responsive: re-render the open collection when the window resizes.
  let _rz;
  window.addEventListener("resize", () => {
    clearTimeout(_rz);
    _rz = setTimeout(() => { if (_currentColl && !screenCollection.hidden) renderCollection(_currentColl.group, _currentColl.meta, _currentColl.themeId); }, 150);
  });

  // Minimal surface for other modules (Globe) to reuse the stamp card + detail screen.
  window.Wall = { openDetail, stampEl };

  load();
})();
