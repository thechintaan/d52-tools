import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GeneratorShell, canvasToBlob, pickFile, readImage, saveFile, useCamera, useProject, type ToolMeta } from "@d52/kit";
import { Button, Card, ChipGroup, Note, RatioIcon, Swatch, Switch, SwitchRow } from "@d52/ui";
import { cells, draw, sample, svg, type DotShape, type Look } from "./halftone";

/* Tool 00 exists to prove the kit: every shared component and journey, in the smallest real tool. */
const META: ToolMeta = {
  id: "kit-demo", number: "00", name: "Kit Demo", version: "0.1", subLabel: "見本",
  description: ["A small halftone generator that uses every shared part.", "Check the kit here before building a tool on it."],
  file: { ext: ".kitdemo", version: 1 },
};

const SHAPES = [["original", "Original", null], ["1:1", "1:1", 1], ["4:5", "4:5", 4 / 5], ["16:9", "16:9", 16 / 9]] as const;
type Shape = typeof SHAPES[number][0];
const INKS = { ink: "#111210", signal: "#E8480C", blue: "#0055BF" } as const;
type Ink = keyof typeof INKS;

interface Source { name: string; w: number; h: number; dataURL: string }
interface State { source: Source | null; shape: Shape; dots: 32 | 48 | 64; dot: DotShape; ink: Ink; invert: boolean; grid: boolean }
const DEFAULTS: State = { source: null, shape: "original", dots: 48, dot: "circle", ink: "ink", invert: false, grid: false };
type Format = "PNG" | "JPEG" | "SVG";

const SAMPLE = { name: "sunset-sample", w: 1600, h: 1200 };

export function App() {
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [background, setBackground] = useState(true);
  const project = useProject(META, DEFAULTS, { fileName: s => s.source?.name ?? SAMPLE.name, onError: setToast });
  const { state: S, set } = project;
  const cam = useCamera();

  // source pixels: decode the saved image once per change; the sample is drawn in code
  const [srcCanvas, setSrcCanvas] = useState<HTMLCanvasElement>(() => sample());
  useEffect(() => {
    if (!S.source) { setSrcCanvas(sample()); return; }
    const img = new Image();
    img.onload = () => { const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; c.getContext("2d")!.drawImage(img, 0, 0); setSrcCanvas(c); };
    img.src = S.source.dataURL;
  }, [S.source]);

  // live camera replaces the pixels without touching history
  const [live, setLive] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!cam.active) { setLive(null); return; }
    let raf = 0, last = 0;
    const tick = (t: number) => { raf = requestAnimationFrame(tick); if (t - last < 80) return; last = t; const g = cam.grab(360); if (g) setLive(g.canvas); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [cam.active, cam.grab]);
  const pixels = live ?? srcCanvas;

  const dims = useMemo(() => {
    const ratio = S.shape === "original" ? pixels.width / pixels.height : SHAPES.find(s => s[0] === S.shape)![2]!;
    return ratio >= 1 ? { cols: S.dots, rows: Math.max(8, Math.round(S.dots / ratio)) } : { cols: Math.max(8, Math.round(S.dots * ratio)), rows: S.dots };
  }, [S.shape, S.dots, pixels]);
  const look: Look = { ...dims, dot: S.dot, ink: INKS[S.ink], paper: "#F1EFE9", invert: S.invert, grid: S.grid, background };
  const data = useMemo(() => cells(pixels, dims.cols, dims.rows), [pixels, dims]);

  // draw the preview to fit the stage
  const out = useRef<HTMLCanvasElement>(null);
  const [cell, setCell] = useState(8);
  useEffect(() => {
    const stage = document.querySelector("[data-stage]") as HTMLElement | null;
    const fit = () => { if (!stage) return; const m = innerWidth < 768; setCell(Math.max(2, Math.min((stage.clientWidth - (m ? 72 : 120)) / dims.cols, (stage.clientHeight - (m ? 72 : 150)) / dims.rows))); };
    fit(); const ro = new ResizeObserver(fit); if (stage) ro.observe(stage); return () => ro.disconnect();
  }, [dims]);
  useEffect(() => { if (out.current) { draw(out.current, data, { ...look, background: true }, cell, 2); out.current.style.width = `${dims.cols * cell}px`; out.current.style.height = `${dims.rows * cell}px`; } });

  const loadFile = useCallback(async (f: File) => {
    if (project.isProjectFile(f)) return project.openFile(f);
    setBusy("Reading image…");
    try {
      const img = await readImage(f, 1000);
      if (cam.active) cam.stop();
      set({ source: { name: img.name, w: img.w, h: img.h, dataURL: img.canvas.toDataURL("image/jpeg", .88) } });
      if (img.large) setToast("Large image — read at reduced size for speed. The result is unaffected.");
    } catch (e) { setToast((e as Error).message); } finally { setBusy(null); }
  }, [project, set, cam]);

  const takePhoto = () => { const g = cam.grab(1000); if (!g) return; cam.stop(); const d = new Date();
    set({ source: { name: `camera-${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}`, w: g.w, h: g.h, dataURL: g.canvas.toDataURL("image/jpeg", .88) } }); };
  const startCamera = async () => { const err = await cam.start(); if (err) setToast(err); };

  const name = (S.source?.name ?? SAMPLE.name) + "-halftone";
  const exportBar = {
    formats: ["PNG", "JPEG", "SVG"] as Format[],
    options: <span className="flex items-center gap-3 text-foreground max-md:mr-auto"><span>Background</span><Switch checked={background} onChange={setBackground} label="Include background in download" /></span>,
    async onDownload(f: Format) {
      if (f === "SVG") return void await saveFile(`${name}.svg`, new Blob([svg(data, look)], { type: "image/svg+xml" }), { description: "SVG", accept: { "image/svg+xml": [".svg"] } });
      const c = draw(document.createElement("canvas"), data, { ...look, background: f === "JPEG" || background }, 20, 1);
      const jpg = f === "JPEG";
      await saveFile(`${name}.${jpg ? "jpg" : "png"}`, await canvasToBlob(c, jpg ? "image/jpeg" : "image/png", .92), { description: f, accept: { [jpg ? "image/jpeg" : "image/png"]: [jpg ? ".jpg" : ".png"] } });
    },
    async onCopy(f: Format) {
      try {
        if (f === "SVG") await navigator.clipboard.writeText(svg(data, look));
        else await navigator.clipboard.write([new ClipboardItem({ "image/png": await canvasToBlob(draw(document.createElement("canvas"), data, look, 20, 1)) })]);
      } catch (e) { setToast("Couldn’t copy here. Use Download instead."); throw e; }
    },
  };

  const src = S.source ?? SAMPLE;
  return (
    <GeneratorShell
      meta={META} project={project} toast={toast} onToastDone={useCallback(() => setToast(null), [])} busy={busy}
      caption={`Fig. 00 — ${cam.active ? "Live camera" : src.name}`}
      hint={cam.active ? "● Live: press Take photo to keep this shot" : "Drop an image or a .kitdemo project anywhere"}
      readout={[`${dims.cols} × ${dims.rows} dots`, `${(dims.cols * dims.rows).toLocaleString()} in total`]}
      onDropFile={loadFile}
      exportBar={exportBar}
      output={<canvas ref={out} className="block shadow-[0_0_0_1px_var(--line)]" aria-label="Halftone preview" />}
      cards={<>
        <Card index="01" title="Source" helper={["Use a photo or your camera.", "You can also drop an image on the canvas."]}>
          <div className="flex items-center gap-3 border border-dashed border-line p-3">
            <img src={S.source?.dataURL ?? srcCanvas.toDataURL("image/jpeg", .7)} alt="" className="h-14 w-14 flex-none object-cover" />
            <div className="min-w-0"><div className="truncate">{cam.active ? "Live camera" : src.name}</div>
              <div className="label mt-1">{cam.active ? "mirrored" : `${src.w} × ${src.h}`} · <button type="button" className="mono-ui text-foreground underline underline-offset-2" onClick={async () => { const f = await pickFile("image/*"); if (f) loadFile(f); }}>Replace</button></div></div>
          </div>
          <div className="mt-3 flex gap-2">
            {cam.active ? <><Button variant="primary" className="flex-1" onClick={takePhoto}>Take photo</Button><Button onClick={cam.stop}>Cancel</Button></>
              : <Button onClick={startCamera}>● Use camera</Button>}
          </div>
        </Card>

        <Card index="02" title="Size" helper={["Pick a shape for your halftone.", "Dots sets how many run along the long side."]}>
          <ChipGroup label="Shape" value={S.shape} onChange={shape => set({ shape })}
            options={SHAPES.map(([value, label, r]) => ({ value, label, icon: <RatioIcon ratio={r} /> }))} />
          <ChipGroup label="Dots" value={S.dots} onChange={dots => set({ dots })} options={[32, 48, 64].map(v => ({ value: v as 32 | 48 | 64, label: v }))} />
          <Note>{dims.cols} × {dims.rows} dots · {(dims.cols * dims.rows).toLocaleString()} in total</Note>
        </Card>

        <Card index="03" title="Look" helper={["Dot shape and ink colour.", "Background is chosen when you download."]}>
          <ChipGroup label="Dot" value={S.dot} onChange={dot => set({ dot })} options={[{ value: "circle", label: "Circle" }, { value: "square", label: "Square" }]} />
          <ChipGroup label="Ink" value={S.ink} onChange={ink => set({ ink })} options={(Object.keys(INKS) as Ink[]).map(k => ({ value: k, label: k === "signal" ? "Signal" : k[0].toUpperCase() + k.slice(1), icon: <Swatch color={INKS[k]} /> }))} />
          <SwitchRow label="Invert" checked={S.invert} onChange={invert => set({ invert })} />
          <SwitchRow label="Grid lines" checked={S.grid} onChange={grid => set({ grid })} />
        </Card>

        <button type="button" className="label self-start py-1" onClick={project.reset}>↺ Reset settings</button>
      </>}
    />
  );
}
