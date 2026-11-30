import { useCallback, useRef, useState } from "react";

const LIMIT = 100;
type Updater<S> = Partial<S> | ((s: S) => S);

/**
 * Undoable state. `set` records one step. For continuous gestures (sliders, dragging) call `live` while
 * moving and `commit(start)` once at the end, so the whole gesture is one undo step.
 */
export function useHistory<S extends object>(initial: S) {
  const [state, setState] = useState(initial);
  const past = useRef<S[]>([]), future = useRef<S[]>([]);
  const [, bump] = useState(0);
  const apply = (s: S, u: Updater<S>) => typeof u === "function" ? u(s) : { ...s, ...u };

  const set = useCallback((u: Updater<S>) => setState(s => {
    const n = apply(s, u); if (n === s) return s;
    past.current.push(s); if (past.current.length > LIMIT) past.current.shift(); future.current = []; bump(x => x + 1); return n;
  }), []);
  const live = useCallback((u: Updater<S>) => setState(s => apply(s, u)), []);
  const commit = useCallback((start: S) => setState(s => {
    if (s === start) return s;
    past.current.push(start); if (past.current.length > LIMIT) past.current.shift(); future.current = []; bump(x => x + 1); return s;
  }), []);
  const replace = useCallback((s: S, keepHistory = false) => { if (!keepHistory) { past.current = []; future.current = []; } setState(s); bump(x => x + 1); }, []);
  const undo = useCallback(() => setState(s => { const p = past.current.pop(); if (!p) return s; future.current.push(s); bump(x => x + 1); return p; }), []);
  const redo = useCallback(() => setState(s => { const n = future.current.pop(); if (!n) return s; past.current.push(s); bump(x => x + 1); return n; }), []);

  return { state, set, live, commit, replace, undo, redo, canUndo: past.current.length > 0, canRedo: future.current.length > 0 };
}
