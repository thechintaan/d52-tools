import { useEffect, useState } from "react";

export type Theme = "ink" | "paper";
const KEY = "d52.theme";
const read = (): Theme | null => { try { const v = localStorage.getItem(KEY); return v === "ink" || v === "paper" ? v : null; } catch { return null; } };
const system = (): Theme => matchMedia("(prefers-color-scheme: dark)").matches ? "ink" : "paper";

/** Ink (dark) / Paper (light). Follows the system until the viewer picks one; the pick is remembered. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => read() ?? system());
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("theme");
    if (q === "ink" || q === "paper") setTheme(q);
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  const toggle = () => setTheme(t => { const n = t === "ink" ? "paper" : "ink"; try { localStorage.setItem(KEY, n); } catch { /* storage unavailable */ } return n; });
  return { theme, toggle };
}
