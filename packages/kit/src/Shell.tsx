import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Crosshairs, IconCheck, IconCopy, IconRedo, IconTheme, IconUndo, Ruler, Select } from "@d52/ui";
import { useTheme } from "./theme";
import { useHotkeys } from "./hotkeys";
import type { ProjectStatus, ToolMeta } from "./project";

export interface ShellProject { status: ProjectStatus; canUndo: boolean; canRedo: boolean; undo(): void; redo(): void; save(): void; open(): void }
export interface ExportBar<F extends string> {
  formats: F[];
  onDownload(format: F): Promise<void> | void;
  onCopy?(format: F): Promise<void>;
  options?: ReactNode;          // tool-specific switches, left of the format menu (spec §3: export bar)
}

const STATUS: Record<ProjectStatus, string> = { sample: "Sample", unsaved: "Unsaved", saved: "Saved", restored: "Restored" };

/**
 * The generator layout every D52 tool shares (spec §2.1): sidebar of cards on the left, the output on a
 * ruled canvas on the right, the export bar in the caption under the output. On phones the canvas sits on
 * top and the export bar pins to the bottom of the screen.
 */
export function GeneratorShell<F extends string>(p: {
  meta: ToolMeta;
  project: ShellProject;
  cards: ReactNode;
  output: ReactNode;
  caption: string;
  hint?: string;
  readout?: [string, string?];
  exportBar: ExportBar<F>;
  onDropFile?: (f: File) => void;
  toast: string | null;
  onToastDone: () => void;
  busy?: string | null;
}) {
  const { theme, toggle } = useTheme();
  const [fmt, setFmt] = useState<F>(() => { try { const v = localStorage.getItem(`d52.${p.meta.id}.fmt`) as F; return p.exportBar.formats.includes(v) ? v : p.exportBar.formats[0]; } catch { return p.exportBar.formats[0]; } });
  const [copied, setCopied] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragN = useRef(0);

  const download = useCallback(() => p.exportBar.onDownload(fmt), [p.exportBar, fmt]);
  useHotkeys({ z: p.project.undo, "shift+z": p.project.redo, s: p.project.save, o: p.project.open, e: download });

  useEffect(() => { if (!p.toast) return; const t = setTimeout(p.onToastDone, 5000); return () => clearTimeout(t); }, [p.toast, p.onToastDone]);
  useEffect(() => {
    if (!p.onDropFile) return;
    const enter = (e: DragEvent) => { e.preventDefault(); dragN.current++; setDragging(true); };
    const leave = () => { if (--dragN.current <= 0) { dragN.current = 0; setDragging(false); } };
    const over = (e: DragEvent) => e.preventDefault();
    const drop = (e: DragEvent) => { e.preventDefault(); dragN.current = 0; setDragging(false); const f = e.dataTransfer?.files[0]; if (f) p.onDropFile!(f); };
    addEventListener("dragenter", enter); addEventListener("dragleave", leave); addEventListener("dragover", over); addEventListener("drop", drop);
    return () => { removeEventListener("dragenter", enter); removeEventListener("dragleave", leave); removeEventListener("dragover", over); removeEventListener("drop", drop); };
  }, [p.onDropFile]);

  const copy = async () => {
    if (!p.exportBar.onCopy) return;
    try { await p.exportBar.onCopy(fmt); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* tool reports its own error */ }
  };
  const dirty = p.project.status === "unsaved";

  return (
    <div className="grid h-full grid-cols-1 md:grid-cols-[var(--sidebar-w)_minmax(0,1fr)] max-md:h-auto max-md:min-h-full">
      <aside className="flex min-h-0 flex-col border-line md:border-r">
        <header className="border-b border-line px-6 py-4 max-md:px-4">
          <div className="mb-4 flex items-center justify-between label">
            <div className="flex gap-3"><span>Tool {p.meta.number}</span><span>v{p.meta.version}</span>{p.meta.subLabel && <span>{p.meta.subLabel}</span>}</div>
            <button type="button" onClick={toggle} aria-label={`Switch to ${theme === "ink" ? "Paper" : "Ink"}`} className="grid h-7 w-7 place-items-center border border-line text-foreground"><IconTheme /></button>
          </div>
          <h1 className="inline-block bg-accent px-1.5 py-0.5 text-base font-bold tracking-[var(--tracking-display)] text-accent-foreground">{p.meta.name}</h1>
          <p className="mt-2 text-xs leading-normal text-muted">{p.meta.description[0]}{p.meta.description[1] && <><br />{p.meta.description[1]}</>}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button onClick={p.project.open} title="Open project (⌘O)">Open</Button>
            <Button onClick={p.project.save} title="Save project (⌘S)">Save</Button>
            <Button icon onClick={p.project.undo} disabled={!p.project.canUndo} title="Undo (⌘Z)" aria-label="Undo"><IconUndo /></Button>
            <Button icon onClick={p.project.redo} disabled={!p.project.canRedo} title="Redo (⇧⌘Z)" aria-label="Redo"><IconRedo /></Button>
            <span className="label ml-auto whitespace-nowrap" aria-live="polite">
              <i className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full border align-[1px] ${dirty ? "border-accent bg-accent" : "border-muted"}`} />{STATUS[p.project.status]}
            </span>
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 overflow-auto px-6 py-4 max-md:overflow-visible max-md:px-4">{p.cards}</div>
        <footer className="flex justify-between border-t border-line px-6 py-3 label max-md:px-4 max-md:pb-24"><span>D52.Studio</span><span>作品 · AGPL</span></footer>
      </aside>

      <main className="dot-grid relative grid min-h-0 place-items-center overflow-hidden bg-canvas max-md:sticky max-md:top-0 max-md:z-10 max-md:-order-1 max-md:h-[45vh] max-md:border-b max-md:border-line" data-stage>
        <div className="absolute left-0 top-0 h-6 w-6 border-b border-r border-line bg-canvas" />
        <Ruler orientation="x" /><Ruler orientation="y" />
        {p.hint && <div className="label absolute left-10 top-10 max-md:hidden">{p.hint}</div>}
        {p.readout && <div className="label absolute right-6 top-10 text-right max-md:hidden"><div>{p.readout[0]}</div>{p.readout[1] && <div>{p.readout[1]}</div>}</div>}
        <div className="relative p-6"><Crosshairs />{p.output}</div>

        <div className="label absolute bottom-3 left-10 right-6 z-20 flex items-center justify-between gap-3 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:border-t max-md:border-line max-md:bg-background max-md:px-4 max-md:py-3">
          <span className="max-md:hidden">{p.caption}</span>
          <div className="flex items-center gap-2 text-foreground max-md:w-full">
            {p.exportBar.options}
            <Select aria-label="Download format" value={fmt} className="w-[88px]" onChange={e => { const v = e.target.value as F; setFmt(v); try { localStorage.setItem(`d52.${p.meta.id}.fmt`, v); } catch { /* ignore */ } }}>
              {p.exportBar.formats.map(f => <option key={f}>{f}</option>)}
            </Select>
            <Button variant="primary" onClick={download} title="Download (⌘E)" className="max-md:flex-1">Download</Button>
            {p.exportBar.onCopy && <Button icon onClick={copy} aria-label="Copy">{copied ? <IconCheck /> : <IconCopy />}</Button>}
          </div>
        </div>

        {dragging && <div className="mono-ui absolute inset-[24px_0_0_24px] z-30 grid place-items-center border-[1.5px] border-dashed border-accent bg-canvas/85">Drop an image or a {p.meta.file.ext} project</div>}
        {p.busy && <div className="label absolute inset-[24px_0_0_24px] z-20 grid place-items-center bg-canvas/70">{p.busy}</div>}
        {p.toast && <div role="alert" className="absolute bottom-20 left-1/2 z-40 flex max-w-[calc(100%-48px)] -translate-x-1/2 items-center gap-2.5 bg-foreground px-3.5 py-2.5 text-background before:h-2 before:w-2 before:flex-none before:bg-accent">{p.toast}</div>}
      </main>
    </div>
  );
}
