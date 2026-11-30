import { useEffect, useRef } from "react";

/** ⌘/Ctrl shortcuts. Keys: "z", "shift+z", "s", "o", "e". Undo stays native inside text fields. */
export function useHotkeys(map: Record<string, () => void>) {
  const ref = useRef(map); ref.current = map;
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const k = (e.shiftKey ? "shift+" : "") + e.key.toLowerCase();
      const inText = (e.target as HTMLElement)?.matches?.("input:not([type=range]):not([type=color]),textarea,[contenteditable]");
      if (inText && (k === "z" || k === "shift+z")) return;
      const fn = ref.current[k]; if (fn) { e.preventDefault(); fn(); }
    };
    addEventListener("keydown", on); return () => removeEventListener("keydown", on);
  }, []);
}
