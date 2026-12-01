// Data layer abstraction. v1 = localStorage. Swap this adapter for a cloud
// adapter later (FastAPI + MongoDB) without touching components.

const KEY = "receipt.machine.v1";

const emptyState = () => ({
  // days: { "2026-06-01": { date, receipts: [{ id, printedAt, archivedAt, items: [] }] } }
  days: {},
  backlog: [], // [{ id, text, fromDate }]
  rolled: {}, // { "2026-06-01": true }
  settings: {
    mode: "script",
    sound: true,
    reducedMotion: false,
    theme: "thermal",
    paper: "thermal", // thermal | kraft
    reprintMode: "unfinished", // full | unfinished | new
  },
});

// Older saves stored a single flat item list per day.
const migrate = (state) => {
  const days = {};
  Object.entries(state.days || {}).forEach(([key, day]) => {
    if (day.receipts) {
      days[key] = day;
      return;
    }
    const items = day.items || [];
    days[key] = {
      date: day.date || key,
      receipts: items.length
        ? [{ id: `mig-${key}`, printedAt: day.printedAt || null, archivedAt: null, items }]
        : [],
    };
  });
  return { ...state, days };
};

export const localAdapter = {
  async load() {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return emptyState();
      const parsed = JSON.parse(raw);
      const base = emptyState();
      return migrate({
        ...base,
        ...parsed,
        settings: { ...base.settings, ...(parsed.settings || {}) },
      });
    } catch {
      return emptyState();
    }
  },
  async save(state) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked; app stays usable in memory */
    }
  },
};

export const storage = localAdapter;
export { emptyState };
