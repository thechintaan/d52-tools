/*
 * Pookie Memo storage layer.
 *
 * Metadata (stamp records) live in chrome.storage.local when running as an
 * extension, and fall back to localStorage when the page is opened directly
 * (so the wall renders in a plain-browser preview too).
 *
 * Image blobs will live in IndexedDB (see Store.putImage/getImage) so a growing
 * wall never hits the ~10MB chrome.storage ceiling. Demo stamps reference bundled
 * sample files by relative URL, so no blobs are needed to render the seed.
 */
(function (global) {
  const KEY = "onestamp:stamps";
  const hasChrome =
    typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;

  // ---- metadata persistence -------------------------------------------------
  async function readAll() {
    if (hasChrome) {
      const res = await chrome.storage.local.get(KEY);
      return res[KEY] || null;
    }
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  async function writeAll(stamps) {
    if (hasChrome) {
      await chrome.storage.local.set({ [KEY]: stamps });
      return;
    }
    localStorage.setItem(KEY, JSON.stringify(stamps));
  }

  // ---- ISO week helpers -----------------------------------------------------
  // Monday-start ISO week key like "2026-W31", plus a human label.
  function isoWeek(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - day);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const week = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
    return { key: d.getUTCFullYear() + "-W" + String(week).padStart(2, "0"), year: d.getUTCFullYear(), week };
  }

  function weekLabel(dateStr) {
    const now = new Date();
    const d = new Date(dateStr);
    const nowW = isoWeek(now).key;
    const dW = isoWeek(d).key;
    if (dW === nowW) return "This Week";
    // "Week of 28 Jul" — Monday of that week
    const day = d.getDay() || 7;
    const monday = new Date(d);
    monday.setDate(d.getDate() - (day - 1));
    return "Week of " + monday.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  }

  // ---- grouping -------------------------------------------------------------
  function groupBy(stamps, keyFn, labelFn, orderFn) {
    const map = new Map();
    for (const s of stamps) {
      const k = keyFn(s);
      if (!map.has(k)) map.set(k, { key: k, label: labelFn(s), stamps: [] });
      map.get(k).stamps.push(s);
    }
    const groups = [...map.values()];
    for (const g of groups) g.stamps.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    groups.sort(orderFn);
    return groups;
  }

  // Captured images are stored as blobs in IndexedDB; a record only keeps an
  // `imageRef`. Resolve those to object URLs (cached) so the UI can use s.image.
  const urlCache = {};
  async function resolveImages(stamps) {
    for (const s of stamps) {
      if (!s.imageRef) continue;
      if (!urlCache[s.imageRef]) {
        const blob = await Store.getImage(s.imageRef);
        if (blob) urlCache[s.imageRef] = URL.createObjectURL(blob);
      }
      if (urlCache[s.imageRef]) s.image = urlCache[s.imageRef];
    }
  }

  const Store = {
    async all() {
      let stamps = await readAll();
      if (!stamps) {
        stamps = seed();
        await writeAll(stamps);
      }
      await resolveImages(stamps);
      return stamps;
    },

    async byCollection() {
      const stamps = await this.all();
      const groups = groupBy(
        stamps,
        (s) => s.collection || "Uncategorized",
        (s) => s.collection || "Uncategorized",
        () => 0
      );
      // Fold in explicitly-created collections that have no stamps yet.
      const meta = await this._collectionsAll();
      const have = new Set(groups.map((g) => g.key));
      for (const name of Object.keys(meta)) {
        if (!have.has(name)) groups.push({ key: name, label: name, stamps: [], _created: meta[name].created || 0 });
      }
      // Most-recently-touched first; empty collections fall back to their created time.
      const recency = (g) => (g.stamps[0] ? new Date(g.stamps[0].createdAt).getTime() : g._created || 0);
      groups.sort((a, b) => recency(b) - recency(a));
      return groups;
    },

    async byWeek() {
      const stamps = await this.all();
      return groupBy(
        stamps,
        (s) => isoWeek(new Date(s.createdAt)).key,
        (s) => weekLabel(s.createdAt),
        (a, b) => (a.key < b.key ? 1 : -1) // newest week first
      );
    },

    async save(stamp) {
      const stamps = await this.all();
      stamps.unshift(stamp);
      await writeAll(stamps);
      return stamp;
    },

    // Patch an existing stamp's fields in place (name, description, …).
    async updateStamp(id, patch) {
      const stamps = await this.all();
      const s = stamps.find((x) => x.id === id);
      if (!s) return null;
      Object.assign(s, patch);
      if (s.imageRef) delete s.image; // blob-backed → re-resolves; URL-backed keeps its image
      await writeAll(stamps);
      return s;
    },

    async remove(id) {
      const stamps = (await this.all()).filter((s) => s.id !== id);
      await writeAll(stamps);
    },

    // Per-collection metadata (description, theme, created) keyed by name.
    async _collectionsAll() {
      if (hasChrome) return (await chrome.storage.local.get("onestamp:collections"))["onestamp:collections"] || {};
      try { return JSON.parse(localStorage.getItem("onestamp:collections") || "{}"); } catch (e) { return {}; }
    },
    async _collectionsWrite(all) {
      if (hasChrome) await chrome.storage.local.set({ "onestamp:collections": all });
      else localStorage.setItem("onestamp:collections", JSON.stringify(all));
    },
    async getCollectionMeta(name) {
      const all = await this._collectionsAll();
      return all[name] || {};
    },
    async setCollectionMeta(name, patch) {
      const all = await this._collectionsAll();
      all[name] = Object.assign({}, all[name], patch);
      await this._collectionsWrite(all);
      return all[name];
    },

    // Distinct collection names — from stamps and from explicitly-created (empty) ones.
    async listCollections() {
      const stamps = await this.all();
      const set = new Set(stamps.map((s) => s.collection || "Uncategorized"));
      const meta = await this._collectionsAll();
      Object.keys(meta).forEach((k) => set.add(k));
      return [...set];
    },

    // Register an empty collection so it shows up before it has any stamps.
    async createCollection(name) {
      name = (name || "").trim();
      if (!name) return null;
      const all = await this._collectionsAll();
      if (!all[name]) { all[name] = { created: Date.now() }; await this._collectionsWrite(all); }
      return name;
    },

    // Rename a collection: retag its stamps and carry its metadata across.
    async renameCollection(oldName, newName) {
      oldName = (oldName || "").trim();
      newName = (newName || "").trim();
      if (!newName || newName === oldName) return newName || oldName;
      const stamps = await this.all();
      let changed = false;
      for (const s of stamps) {
        if ((s.collection || "Uncategorized") === oldName) { s.collection = newName; changed = true; }
      }
      if (changed) await writeAll(stamps);
      const all = await this._collectionsAll();
      if (all[oldName]) {
        all[newName] = Object.assign({}, all[oldName], all[newName]); // keep existing target's choices
        delete all[oldName];
        await this._collectionsWrite(all);
      }
      return newName;
    },

    // Move one stamp to another collection.
    async setStampCollection(id, collection) {
      const stamps = await this.all();
      const s = stamps.find((x) => x.id === id);
      if (!s) return;
      s.collection = (collection || "").trim() || "Uncategorized";
      await writeAll(stamps);
      return s.collection;
    },

    // Global app theme (shared by home + all collections).
    async getTheme() {
      if (hasChrome) return (await chrome.storage.local.get("onestamp:theme"))["onestamp:theme"] || "mint";
      return localStorage.getItem("onestamp:theme") || "mint";
    },
    async setTheme(id) {
      if (hasChrome) await chrome.storage.local.set({ "onestamp:theme": id });
      else localStorage.setItem("onestamp:theme", id);
    },

    // Image blobs (used once real captures exist). No-ops are fine for the seed.
    async putImage(id, blob) {
      const db = await openImageDB();
      return new Promise((res, rej) => {
        const tx = db.transaction("images", "readwrite");
        tx.objectStore("images").put(blob, id);
        tx.oncomplete = () => res(id);
        tx.onerror = () => rej(tx.error);
      });
    },
    async getImage(id) {
      const db = await openImageDB();
      return new Promise((res, rej) => {
        const tx = db.transaction("images", "readonly");
        const r = tx.objectStore("images").get(id);
        r.onsuccess = () => res(r.result || null);
        r.onerror = () => rej(r.error);
      });
    },

    // ---- data safety: delete collection (reversible) ----------------------
    // Returns a backup blob { name, stamps, meta } so a delete can be undone.
    async deleteCollection(name, opts) {
      opts = opts || {};
      const stamps = await this.all();
      const inColl = stamps
        .filter((s) => (s.collection || "Uncategorized") === name)
        .map((s) => { const r = Object.assign({}, s); if (r.imageRef) delete r.image; return r; });
      const meta = (await this._collectionsAll())[name] || null;
      let kept;
      if (opts.keepStamps) {
        for (const s of stamps) if ((s.collection || "Uncategorized") === name) s.collection = "Uncategorized";
        kept = stamps;
      } else {
        kept = stamps.filter((s) => (s.collection || "Uncategorized") !== name);
      }
      await writeAll(kept);
      const all = await this._collectionsAll();
      delete all[name];
      await this._collectionsWrite(all);
      return { name, stamps: inColl, meta };
    },
    async restoreCollection(backup) {
      if (!backup) return;
      const stamps = await this.all();
      const byId = new Map(stamps.map((s) => [s.id, s]));
      for (const r of backup.stamps || []) byId.set(r.id, r);
      await writeAll([...byId.values()]);
      if (backup.meta) {
        const all = await this._collectionsAll();
        all[backup.name] = backup.meta;
        await this._collectionsWrite(all);
      }
    },

    // ---- data safety: full backup export / import -------------------------
    async exportAll() {
      const stamps = await this.all();
      const out = [];
      for (const s of stamps) {
        const rec = Object.assign({}, s);
        if (s.imageRef) {
          delete rec.image; // transient object URL — rehydrate from the blob
          const blob = await this.getImage(s.imageRef);
          if (blob) rec._imageData = await blobToDataURL(blob);
        }
        // else: keep rec.image (a stable bundled-asset URL)
        out.push(rec);
      }
      const collections = await this._collectionsAll();
      return { app: "pookie-memo", version: 1, exportedAt: new Date().toISOString(), stamps: out, collections };
    },
    async importAll(data, opts) {
      opts = opts || {};
      if (!data || !Array.isArray(data.stamps)) throw new Error("not a Pookie Memo backup");
      const current = opts.merge === false ? [] : await this.all();
      const byId = new Map(current.map((s) => [s.id, s]));
      for (const raw of data.stamps) {
        const rec = Object.assign({}, raw);
        if (rec._imageData) {
          const ref = rec.imageRef || ("img_" + (rec.id || Date.now()) + "_" + Math.random().toString(36).slice(2));
          await this.putImage(ref, await dataURLToBlob(rec._imageData));
          rec.imageRef = ref;
          delete rec._imageData;
        }
        if (rec.imageRef) delete rec.image; // blob-backed re-resolves; URL-backed keeps its image
        byId.set(rec.id, rec);
      }
      const merged = [...byId.values()];
      await writeAll(merged);
      if (data.collections) {
        const all = opts.merge === false ? {} : await this._collectionsAll();
        Object.assign(all, data.collections);
        await this._collectionsWrite(all);
      }
      return merged.length;
    },
  };

  function blobToDataURL(blob) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.readAsDataURL(blob);
    });
  }
  async function dataURLToBlob(durl) {
    return await (await fetch(durl)).blob();
  }

  function openImageDB() {
    return new Promise((res, rej) => {
      const req = indexedDB.open("onestamp", 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains("images")) req.result.createObjectStore("images");
      };
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
  }

  // ---- demo seed ------------------------------------------------------------
  function seed() {
    const imgs = [
      "IMG_0107.jpeg", "IMG_0118.jpeg", "IMG_0166.jpeg", "IMG_0253.jpeg", "IMG_0256.jpeg",
      "IMG_0257.jpeg", "IMG_0258.jpeg", "IMG_0259.jpeg", "IMG_0260.jpeg", "IMG_0271.JPG",
    ].map((f) => "assets/samples/" + f);

    const names = ["Orange Porsche", "Racing Lineup", "Green SUV", "Red Racer", "Black & Gold",
      "Yellow Classic", "White Porsche", "Red Thunder", "Blue Truck", "Orange Racer"];

    const stamps = [];
    let n = 0;
    const day = 86400000;
    const now = Date.now();

    // A collection with `count` stamps whose dates start `startDaysAgo` back and step by `stepDays`.
    function make(collection, count, startDaysAgo, stepDays) {
      for (let i = 0; i < count; i++) {
        const created = new Date(now - (startDaysAgo + i * stepDays) * day);
        stamps.push({
          id: "s" + (n++).toString(36) + Date.now().toString(36) + i,
          name: names[(n + i) % names.length],
          description: "",
          collection,
          image: imgs[(n + i) % imgs.length],
          createdAt: created.toISOString(),
          rotation: (Math.random() * 6 - 3),
        });
      }
    }

    make("Die Cast Stamps", 21, 0, 1.6); // large, spans several weeks
    make("Wanders", 6, 2, 3);
    make("Friends", 9, 1, 2.2);
    make("Cafés", 4, 5, 4);
    return stamps;
  }

  global.Store = Store;
})(window);
