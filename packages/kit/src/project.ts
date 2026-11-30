import { useCallback, useEffect, useRef, useState } from "react";
import { get as idbGet, set as idbSet } from "idb-keyval";
import { useHistory } from "./history";
import { pickFile, saveFile, forgetHandle } from "./files";

export interface ToolMeta {
  id: string;            // "brick-mosaic"
  number: string;        // "01"
  name: string;          // "Brick Mosaic"
  version: string;       // "0.1"
  subLabel?: string;     // "ブロック"
  description: [string, string?];
  file: { ext: string; version: number };  // ".brick", 1
}

export interface ProjectFile<S> { tool: string; version: number; savedAt: string; state: S }
export type ProjectStatus = "sample" | "unsaved" | "saved" | "restored";

/**
 * The shared project lifecycle: undoable state, autosave to IndexedDB, Save/Open of a project file,
 * and a status the header shows. Tools give their defaults, a name for the file, and optional migrate/normalize.
 */
export function useProject<S extends object>(meta: ToolMeta, defaults: S, opts: {
  fileName: (s: S) => string;
  normalize?: (s: S) => S;                                   // fill new fields on old saves
  migrate?: (state: unknown, fromVersion: number) => S;      // when meta.file.version increases
  onError: (message: string) => void;
}) {
  const h = useHistory(defaults);
  const initialRef = useRef(defaults), savedRef = useRef<S | null>(null);
  const [restored, setRestored] = useState(false);
  const [ready, setReady] = useState(false);
  const [, bump] = useState(0);
  const key = `d52.${meta.id}.autosave`;
  const norm = opts.normalize ?? ((s: S) => s);

  // restore autosave once
  useEffect(() => {
    if (new URLSearchParams(location.search).has("fresh")) { setReady(true); return; }
    idbGet(key).then((v: { state: S } | undefined) => {
      if (v?.state) { const s = norm({ ...defaults, ...v.state }); h.replace(s); initialRef.current = s; setRestored(true); }
    }).catch(() => { /* storage unavailable: start fresh */ }).finally(() => setReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // autosave (debounced) once something changed
  useEffect(() => {
    if (!ready || h.state === initialRef.current && !restored) return;
    const t = setTimeout(() => { idbSet(key, { state: h.state, at: Date.now() }).catch(() => {}); }, 400);
    return () => clearTimeout(t);
  }, [h.state, ready, key, restored]);

  const status: ProjectStatus = h.state === savedRef.current ? "saved"
    : h.state === initialRef.current ? (restored ? "restored" : "sample") : "unsaved";

  const save = useCallback(async () => {
    const file: ProjectFile<S> = { tool: meta.id, version: meta.file.version, savedAt: new Date().toISOString(), state: h.state };
    const r = await saveFile(opts.fileName(h.state) + meta.file.ext, new Blob([JSON.stringify(file)], { type: "application/json" }),
      { description: `${meta.name} project`, accept: { "application/json": [meta.file.ext] } }, meta.id);
    if (r === "saved") { savedRef.current = h.state; bump(x => x + 1); }
  }, [h, meta, opts]);

  const openFile = useCallback(async (file: File) => {
    let p: ProjectFile<unknown>;
    try { p = JSON.parse(await file.text()); } catch { return opts.onError(`“${file.name}” isn’t a ${meta.name} project.`); }
    if (p.tool !== meta.id) return opts.onError(`“${file.name}” belongs to ${p.tool ? `another tool (${p.tool})` : "no D52 tool"}.`);
    if (p.version > meta.file.version) return opts.onError(`This project was saved by a newer version of ${meta.name}.`);
    let s = p.version < meta.file.version && opts.migrate ? opts.migrate(p.state, p.version) : p.state as S;
    s = norm({ ...defaults, ...s });
    forgetHandle(meta.id);
    h.set(() => s); savedRef.current = s;
  }, [h, meta, opts, defaults, norm]);

  const open = useCallback(async () => { const f = await pickFile(`${meta.file.ext},.json,application/json`); if (f) await openFile(f); }, [openFile, meta]);
  const isProjectFile = (f: File) => f.name.endsWith(meta.file.ext) || f.name.endsWith(".json") || f.type === "application/json";

  return { ...h, status, ready, save, open, openFile, isProjectFile, reset: () => h.set(defaults) };
}
