import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { storage, emptyState } from "../lib/storage";
import { dayKey, tomorrowKey } from "../lib/dates";

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const nowIso = () => new Date().toISOString();

const liveIndex = (receipts = []) => {
  for (let i = receipts.length - 1; i >= 0; i -= 1) if (!receipts[i].archivedAt) return i;
  return -1;
};

export function useMachine() {
  const [state, setState] = useState(() => emptyState());
  const [ready, setReady] = useState(false);
  const [rollNotice, setRollNotice] = useState(0);
  const today = dayKey();
  const firstSave = useRef(true);

  useEffect(() => {
    (async () => {
      const loaded = await storage.load();
      // roll unfinished items from past days into the backlog, once per day
      let moved = 0;
      const next = { ...loaded, rolled: { ...loaded.rolled }, backlog: [...loaded.backlog] };
      Object.keys(next.days).forEach((key) => {
        if (key >= today || next.rolled[key]) return;
        (next.days[key].receipts || []).forEach((r) => {
          r.items.filter((i) => !i.done).forEach((i) => {
            next.backlog.push({ id: uid(), text: i.text, fromDate: key, project: i.project || null });
            moved += 1;
          });
        });
        next.rolled[key] = true;
      });
      setState(next);
      setRollNotice(moved);
      setReady(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (firstSave.current) firstSave.current = false;
    storage.save(state);
  }, [state, ready]);

  const settings = state.settings;
  const todayDay = state.days[today] || { date: today, receipts: [] };
  const receipts = useMemo(() => todayDay.receipts || [], [todayDay]);
  const live = useMemo(() => {
    const idx = liveIndex(receipts);
    return idx === -1 ? null : receipts[idx];
  }, [receipts]);
  const items = useMemo(() => (live ? live.items : []), [live]);

  const patchLive = useCallback(
    (fn) => {
      setState((s) => {
        const day = s.days[today];
        if (!day) return s;
        const rs = [...(day.receipts || [])];
        const idx = liveIndex(rs);
        if (idx === -1) return s;
        rs[idx] = fn(rs[idx]);
        return { ...s, days: { ...s.days, [today]: { ...day, receipts: rs } } };
      });
    },
    [today],
  );

  // Every print crumples the live sheet into the archive and prints a fresh copy.
  const printLines = useCallback(
    (lines, opts = {}) => {
      const clean = (lines || []).map((t) => t.trim()).filter(Boolean);
      const mode = opts.reprintMode || settings.reprintMode || "unfinished";
      const now = nowIso();
      setState((s) => {
        const day = s.days[today] || { date: today, receipts: [] };
        const rs = [...(day.receipts || [])];
        const idx = liveIndex(rs);
        let carried = [];
        if (idx !== -1) {
          const cur = rs[idx];
          if (mode === "full") carried = cur.items.map((i) => ({ ...i, id: uid() }));
          else if (mode === "unfinished")
            carried = cur.items
              .filter((i) => !i.done)
              .map((i) => ({ ...i, id: uid(), done: false, doneAt: null }));
          rs[idx] = { ...cur, archivedAt: now };
        }
        const fresh = clean.map((text) => ({
          id: uid(),
          text,
          done: false,
          createdAt: now,
          project: null,
        }));
        rs.push({ id: uid(), printedAt: now, archivedAt: null, items: [...carried, ...fresh] });
        return { ...s, days: { ...s.days, [today]: { ...day, receipts: rs } } };
      });
      return clean.length;
    },
    [settings.reprintMode, today],
  );

  const toggleItem = useCallback(
    (id) => {
      patchLive((r) => ({
        ...r,
        items: r.items.map((i) =>
          i.id === id ? { ...i, done: !i.done, doneAt: !i.done ? nowIso() : null } : i,
        ),
      }));
    },
    [patchLive],
  );

  const editItem = useCallback(
    (id, text) => {
      const t = text.trim();
      patchLive((r) => ({
        ...r,
        items: t
          ? r.items.map((i) => (i.id === id ? { ...i, text: t, editedAt: nowIso() } : i))
          : r.items.filter((i) => i.id !== id),
      }));
    },
    [patchLive],
  );

  const removeItem = useCallback(
    (id) => patchLive((r) => ({ ...r, items: r.items.filter((i) => i.id !== id) })),
    [patchLive],
  );

  // Crumple the live sheet into the archive box; unfinished lines go to the backlog.
  const archiveLive = useCallback(() => {
    const undone = items.filter((i) => !i.done);
    const now = nowIso();
    setState((s) => {
      const day = s.days[today];
      if (!day) return s;
      const rs = [...(day.receipts || [])];
      const idx = liveIndex(rs);
      if (idx === -1) return s;
      rs[idx] = { ...rs[idx], archivedAt: now };
      return {
        ...s,
        backlog: [
          ...s.backlog,
          ...undone.map((i) => ({ id: uid(), text: i.text, fromDate: today, project: i.project || null })),
        ],
        days: { ...s.days, [today]: { ...day, receipts: rs } },
      };
    });
    return undone.length;
  }, [items, today]);

  const moveUnfinishedToTomorrow = useCallback(() => {
    const undone = items.filter((i) => !i.done);
    if (!undone.length) return 0;
    const tk = tomorrowKey();
    const now = nowIso();
    setState((s) => {
      const day = s.days[today];
      const rs = [...(day?.receipts || [])];
      const idx = liveIndex(rs);
      if (idx !== -1) rs[idx] = { ...rs[idx], items: rs[idx].items.filter((i) => i.done) };
      const tDay = s.days[tk] || { date: tk, receipts: [] };
      const tRs = [...(tDay.receipts || [])];
      const tIdx = liveIndex(tRs);
      const moved = undone.map((i) => ({
        id: uid(),
        text: i.text,
        done: false,
        createdAt: now,
        project: i.project || null,
      }));
      if (tIdx === -1) tRs.push({ id: uid(), printedAt: now, archivedAt: null, items: moved });
      else tRs[tIdx] = { ...tRs[tIdx], items: [...tRs[tIdx].items, ...moved] };
      return {
        ...s,
        days: {
          ...s.days,
          [today]: { ...day, receipts: rs },
          [tk]: { ...tDay, receipts: tRs },
        },
      };
    });
    return undone.length;
  }, [items, today]);

  const tagProject = useCallback(
    (project) => {
      const n = items.filter((i) => !i.done).length;
      if (!n) return 0;
      patchLive((r) => ({ ...r, items: r.items.map((i) => (i.done ? i : { ...i, project })) }));
      return n;
    },
    [items, patchLive],
  );

  const removeFromBacklog = useCallback((ids) => {
    const set = new Set(ids);
    setState((s) => ({ ...s, backlog: s.backlog.filter((b) => !set.has(b.id)) }));
  }, []);

  const setSettings = useCallback((patch) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  // Every crumpled sheet, newest first.
  const archive = useMemo(() => {
    const out = [];
    Object.values(state.days).forEach((d) =>
      (d.receipts || []).forEach((r) => {
        if (r.archivedAt) out.push({ ...r, date: d.date });
      }),
    );
    return out.sort((a, b) => (a.archivedAt < b.archivedAt ? 1 : -1));
  }, [state.days]);

  // date -> every receipt printed that day (for the calendar markers)
  const byDate = useMemo(() => {
    const map = {};
    Object.values(state.days).forEach((d) => {
      const rs = (d.receipts || []).filter((r) => r.items.length);
      if (rs.length) map[d.date] = rs;
    });
    return map;
  }, [state.days]);

  return {
    ready,
    today,
    items,
    live,
    receiptCountToday: receipts.filter((r) => r.items.length).length,
    backlog: state.backlog,
    archive,
    byDate,
    settings,
    setSettings,
    rollNotice,
    printLines,
    toggleItem,
    editItem,
    removeItem,
    archiveLive,
    moveUnfinishedToTomorrow,
    tagProject,
    removeFromBacklog,
  };
}
