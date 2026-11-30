import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type KeyboardEvent as RKeyboardEvent } from "react";
import { GeneratorShell, canvasToBlob, pickFile, readImage, saveFile, useCamera, useProject, type ToolMeta } from "@d52/kit";
import { Button, Card, Chip, ChipGroup, Group, Note, RatioIcon, Swatch, Switch, SwitchRow } from "@d52/ui";
import { DETAILS, FORMATS, FRAMES, border, compute, draw, frameHex, funnyName, place, readout, sampleCanvas, svg, type Detail, type FrameId, type FrameStyle, type Look, type Pixels } from "./mosaic";

/* Tool 01. Behaviour follows the locked UX prototype (docs/mock/brick-mosaic-ux.html, D11). */
const META: ToolMeta = {
  id: "brick-mosaic", number: "01", name: "Mosaic", version: "0.1", subLabel: "ブロック",
  description: ["Turn any image into a brick mosaic in its true colours.", "Pick a size and a frame, then download."],
  file: { ext: ".brick", version: 1 },
};

interface Source { name: string; w: number; h: number; dataURL: string }
interface State extends Look { source: Source | null; tilt: boolean }
const LOOK: Omit<State, "source"> = {
  format: "original", detail: 64, fill: true, fx: .5, fy: .5, studs: true, grid: false, tilt: true,
  frame: "red", frameCustom: "#E8480C", frameW: 2, frameStyle: "tiles", mat: false,
};
const DEFAULTS: State = { ...LOOK, source: null };
const SAMPLE = { name: "sunset-sample", w: 1600, h: 1200 };
type Fmt = "PNG" | "JPEG" | "SVG";

const normalize = (s: State): State => ({ ...s, detail: DETAILS.reduce((a, b) => Math.abs(b - s.detail) < Math.abs(a - s.detail) ? b : a) as Detail });
const pixelsOf = (canvas: HTMLCanvasElement, w: number, h: number): Pixels =>
  ({ canvas, w, h, data: canvas.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, canvas.width, canvas.height).data });

export function App() {
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [withFrame, setWithFrame] = useState(() => { try { return localStorage.getItem("d52.brick-mosaic.exFrame") !== "0"; } catch { return true; } });
  const project = useProject(META, DEFAULTS, { fileName: s => s.source?.name ?? SAMPLE.name, normalize, onError: setToast });
  const { state: S, set } = project;
  const cam = useCamera();

  // source pixels: decode the saved image once per change; the sample is drawn in code
  const [srcPx, setSrcPx] = useState<Pixels>(() => pixelsOf(sampleCanvas(), SAMPLE.w, SAMPLE.h));
  useEffect(() => {
    if (!S.source) { setSrcPx(pixelsOf(sampleCanvas(), SAMPLE.w, SAMPLE.h)); return; }
    const { w, h, dataURL } = S.source, img = new Image();
    img.onload = () => { const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; c.getContext("2d")!.drawImage(img, 0, 0); setSrcPx(pixelsOf(c, w, h)); };
    img.src = dataURL;
  }, [S.source]);

  // live camera replaces the pixels without touching history
  const [live, setLive] = useState<Pixels | null>(null);
  useEffect(() => {
    if (!cam.active) { setLive(null); return; }
    let raf = 0, last = 0;
    const tick = (t: number) => { raf = requestAnimationFrame(tick); if (t - last < 80) return; last = t; const g = cam.grab(360); if (g) setLive(pixelsOf(g.canvas, g.w, g.h)); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [cam.active, cam.grab]);
  const px = live ?? srcPx;

  // dragging to reposition previews live, then lands as one undo step
  const [pan, setPan] = useState<{ fx: number; fy: number } | null>(null);
  const look: State = pan ? { ...S, ...pan } : S;
  const grid = useMemo(() => compute(look, px), [px, look.format, look.detail, look.fill, look.fx, look.fy]); // eslint-disable-line react-hooks/exhaustive-deps
  const B = border(look, grid.w, grid.h);
  const pl = place(look, px, grid.w, grid.h);
  const pannable = S.fill && (pl.canPanX || pl.canPanY);

  // fit the preview to the stage
  const out = useRef<HTMLCanvasElement>(null);
  const [cell, setCell] = useState(8);
  useEffect(() => {
    const stage = document.querySelector("[data-stage]") as HTMLElement | null;
    const fit = () => { if (!stage) return; const m = innerWidth < 768; setCell(Math.max(2, Math.min((stage.clientWidth - (m ? 72 : 120)) / (grid.w + 2 * B), (stage.clientHeight - (m ? 72 : 150)) / (grid.h + 2 * B)))); };
    fit(); const ro = new ResizeObserver(fit); if (stage) ro.observe(stage); return () => ro.disconnect();
  }, [grid.w, grid.h, B]);
  useEffect(() => {
    const c = out.current; if (!c) return;
    draw(c, grid, look, cell, 2); c.style.width = `${(grid.w + 2 * B) * cell}px`; c.style.height = `${(grid.h + 2 * B) * cell}px`;
  });

  // 3D tilt + glare: preview only, follows the pointer over the stage
  const tilt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const stage = document.querySelector("[data-stage]") as HTMLElement | null, t = tilt.current; if (!stage || !t) return;
    const reset = () => { t.style.setProperty("--rx", "0deg"); t.style.setProperty("--ry", "0deg"); t.dataset.hover = ""; };
    if (!S.tilt) { reset(); return; }
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const move = (e: PointerEvent) => {
      if (reduce.matches || e.pointerType === "touch") return;
      const r = t.getBoundingClientRect(), cx = Math.max(-.5, Math.min(1.5, (e.clientX - r.left) / r.width)), cy = Math.max(-.5, Math.min(1.5, (e.clientY - r.top) / r.height));
      t.style.setProperty("--rx", `${((.5 - cy) * 10).toFixed(2)}deg`); t.style.setProperty("--ry", `${((cx - .5) * 14).toFixed(2)}deg`);
      t.style.setProperty("--gx", `${(cx * 100).toFixed(1)}%`); t.style.setProperty("--gy", `${(cy * 100).toFixed(1)}%`); t.dataset.hover = "1";
    };
    stage.addEventListener("pointermove", move); stage.addEventListener("pointerleave", reset);
    return () => { stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerleave", reset); };
  }, [S.tilt]);

  const drag = useRef<{ x: number; y: number; fx: number; fy: number; ovx: number; ovy: number } | null>(null);
  const onDown = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (!pannable) return;
    drag.current = { x: e.clientX, y: e.clientY, fx: S.fx, fy: S.fy, ovx: (pl.dw - grid.w) * cell, ovy: (pl.dh - grid.h) * cell };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: RPointerEvent<HTMLCanvasElement>) => {
    const d = drag.current; if (!d) return;
    // dragging right reveals more of the left side, so the offset fraction goes down
    setPan({ fx: d.ovx > 0 ? Math.max(0, Math.min(1, d.fx - (e.clientX - d.x) / d.ovx)) : d.fx, fy: d.ovy > 0 ? Math.max(0, Math.min(1, d.fy - (e.clientY - d.y) / d.ovy)) : d.fy });
  };
  const onUp = () => { if (!drag.current) return; drag.current = null; if (pan && (pan.fx !== S.fx || pan.fy !== S.fy)) set(pan); setPan(null); };
  const onKey = (e: RKeyboardEvent) => {
    const m = ({ ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, -.05], ArrowDown: [0, .05] } as Record<string, number[]>)[e.key];
    if (!m || !pannable) return; e.preventDefault();
    set({ fx: Math.max(0, Math.min(1, S.fx + m[0])), fy: Math.max(0, Math.min(1, S.fy + m[1])) });
  };

  const loadFile = useCallback(async (f: File) => {
    if (project.isProjectFile(f)) return project.openFile(f);
    setBusy("Reading image…");
    try {
      const img = await readImage(f, 1200);
      if (cam.active) cam.stop();
      set({ source: { name: img.name, w: img.w, h: img.h, dataURL: img.canvas.toDataURL("image/jpeg", .9) }, fx: .5, fy: .5 });
      setNote(img.large ? "Large image — read at reduced size for speed. The mosaic is unaffected." : null);
    } catch (e) { setToast((e as Error).message); } finally { setBusy(null); }
  }, [project, set, cam]);

  const takePhoto = () => {
    const g = cam.grab(1200); if (!g) return; cam.stop(); setNote(null);
    set({ source: { name: funnyName(), w: g.w, h: g.h, dataURL: g.canvas.toDataURL("image/jpeg", .9) }, fx: .5, fy: .5 });
  };
  const startCamera = async () => { const err = await cam.start(); if (err) setToast(err); };

  // custom frame colour: the chip opens the system colour picker
  const colour = useRef<HTMLInputElement>(null);
  const pickFrame = (id: FrameId) => {
    if (id === "custom") { const i = colour.current!; i.value = S.frameCustom.toLowerCase(); i.click(); if (S.frame !== "custom") set({ frame: "custom" }); return; }
    if (id !== S.frame) set({ frame: id });
  };
  const hasFrame = !!frameHex(S);

  const src = S.source ?? SAMPLE;
  const name = src.name + "-mosaic" + (hasFrame && !withFrame ? "-no-frame" : "");
  const toggleFrame = (v: boolean) => { setWithFrame(v); try { localStorage.setItem("d52.brick-mosaic.exFrame", v ? "1" : "0"); } catch { /* ignore */ } };
  const exportBar = {
    formats: ["PNG", "JPEG", "SVG"] as Fmt[],
    options: hasFrame
      ? <span className="flex items-center gap-3 max-md:mr-auto"><span className="max-md:hidden">Include frame</span><span className="md:hidden">Frame</span><Switch checked={withFrame} onChange={toggleFrame} label="Include frame in download" /></span>
      : <span className="mr-3 text-muted max-md:hidden">21.44° N · 69.62° E</span>,
    async onDownload(f: Fmt) {
      if (cam.active) return setToast("Take a photo first, then download.");
      if (f === "SVG") return void await saveFile(`${name}.svg`, new Blob([svg(grid, S, withFrame)], { type: "image/svg+xml" }), { description: "SVG", accept: { "image/svg+xml": [".svg"] } });
      const jpg = f === "JPEG", c = draw(document.createElement("canvas"), grid, S, 20, 1, withFrame);
      await saveFile(`${name}.${jpg ? "jpg" : "png"}`, await canvasToBlob(c, jpg ? "image/jpeg" : "image/png", .92), { description: f, accept: { [jpg ? "image/jpeg" : "image/png"]: [jpg ? ".jpg" : ".png"] } });
    },
    async onCopy(f: Fmt) {
      try {
        if (f === "SVG") await navigator.clipboard.writeText(svg(grid, S, withFrame));
        else await navigator.clipboard.write([new ClipboardItem({ "image/png": await canvasToBlob(draw(document.createElement("canvas"), grid, S, 20, 1, withFrame)) })]);
      } catch (e) { setToast("Couldn’t copy here. Use Download instead."); throw e; }
    },
  };

  const save = useCallback(() => { if (cam.active) setToast("Take a photo first, then save the project."); else project.save(); }, [cam.active, project]);
  const [sizeLine, totalLine] = readout(grid);
  const thumb = useMemo(() => S.source?.dataURL ?? srcPx.canvas.toDataURL("image/jpeg", .7), [S.source, srcPx]);

  return (
    <GeneratorShell
      meta={META} project={{ ...project, save }} toast={toast} onToastDone={useCallback(() => setToast(null), [])} busy={busy}
      caption={`Fig. 01 — ${cam.active ? "Live camera" : src.name}`}
      hint={cam.active ? "● Live: press Take photo to keep this shot" : pannable ? "Drag the mosaic to reposition" : "Drop an image or a .brick project anywhere"}
      readout={[sizeLine, totalLine]}
      onDropFile={loadFile}
      exportBar={exportBar}
      output={
        <div style={{ perspective: 1400 }}>
          <div ref={tilt} data-tilt={S.tilt ? "on" : "off"}
            className="relative transition-transform duration-150 ease-out [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] data-[tilt=on]:shadow-[0_40px_80px_-24px_rgb(0_0_0/.6),0_16px_32px_-14px_rgb(0_0_0/.4)]">
            <canvas ref={out} tabIndex={0} aria-label="Mosaic. When cropped, use arrow keys or drag to reposition."
              onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onKeyDown={onKey}
              className={`block max-w-full shadow-[0_0_0_1px_var(--line)] ${pannable ? "cursor-grab touch-none active:cursor-grabbing" : ""}`} />
            <div aria-hidden className="glare" />
          </div>
        </div>}
      cards={<>
        <Card index="01" title="Source" helper={["Use a photo or your camera.", "You can also drop an image on the canvas."]}>
          <div className="flex items-center gap-3 border border-dashed border-line p-3">
            <img src={thumb} alt="" className="h-14 w-14 flex-none object-cover" />
            <div className="min-w-0"><div className="break-words">{cam.active ? "Live camera" : src.name}</div>
              <div className="label mt-1">{cam.active ? "mirrored" : `${src.w} × ${src.h}`} · <button type="button" className="mono-ui text-foreground underline underline-offset-2" onClick={async () => { const f = await pickFile("image/*"); if (f) loadFile(f); }}>Replace</button></div></div>
          </div>
          <div className="mt-3 flex gap-2">
            {cam.active ? <><Button variant="primary" className="flex-1" onClick={takePhoto}>Take photo</Button><Button onClick={cam.stop}>Cancel</Button></>
              : <Button onClick={startCamera}>● Use camera</Button>}
          </div>
          {note && <Note>{note}</Note>}
        </Card>

        <Card index="02" title="Size" helper={["Pick a shape for your mosaic.", "Bricks sets how many run along the long side."]}>
          <ChipGroup label="Shape" value={S.format} onChange={format => set({ format, fx: .5, fy: .5 })}
            options={FORMATS.map(([value, label, r]) => ({ value, label, icon: <RatioIcon ratio={r} /> }))} />
          <ChipGroup label="Bricks" value={S.detail} onChange={detail => set({ detail })} options={DETAILS.map(v => ({ value: v, label: v }))} />
          <SwitchRow label="Crop to fill" checked={S.fill} onChange={fill => set({ fill })} />
          <Note>{grid.w} × {grid.h} bricks · {(grid.w * grid.h).toLocaleString("en")} in total</Note>
        </Card>

        <Card index="03" title="Frame" helper={["A brick border around your mosaic.", "Choose to include it when you download."]}>
          <Group label="Colour">
            <div role="group" aria-label="Colour" className="flex flex-wrap gap-1.5">
              {FRAMES.map(([id, label, hex]) => (
                <Chip key={id} pressed={S.frame === id} onClick={() => pickFrame(id)}
                  icon={id === "none" ? <Swatch none /> : id === "mixed" ? <span className="inline-block h-3 w-3 flex-none border border-line bg-[conic-gradient(#C91A09_0_25%,#F2CD37_0_50%,#0055BF_0_75%,#237841_0)]" /> : <Swatch color={id === "custom" ? S.frameCustom : hex!} />}>
                  {label}
                </Chip>))}
            </div>
            <input ref={colour} type="color" className="sr-only" tabIndex={-1} aria-hidden onChange={e => set({ frame: "custom", frameCustom: e.target.value.toUpperCase() })} />
          </Group>
          {S.frame !== "none" && <>
            <ChipGroup label="Style" value={S.frameStyle} onChange={frameStyle => set({ frameStyle })}
              options={([["tiles", "Tiles"], ["bricks", "Bricks"], ["classic", "Classic"]] as [FrameStyle, string][]).map(([value, label]) => ({ value, label }))} />
            <ChipGroup label="Thickness" value={S.frameW} onChange={frameW => set({ frameW })} options={([1, 2, 3, 4] as const).map(v => ({ value: v, label: v }))} />
            <SwitchRow label="White mat" checked={S.mat} onChange={mat => set({ mat })} />
          </>}
        </Card>

        <Card index="04" title="Look" helper={["Finishing touches for the bricks.", "3D tilt changes the preview only."]}>
          <SwitchRow label="Studs" checked={S.studs} onChange={studs => set({ studs })} />
          <SwitchRow label="Grid lines" checked={S.grid} onChange={grid => set({ grid })} />
          <SwitchRow label="3D tilt" checked={S.tilt} onChange={tilt => set({ tilt })} />
        </Card>

        <button type="button" className="label self-start py-1" onClick={() => set(s => ({ ...s, ...LOOK }))}>↺ Reset settings</button>
      </>}
    />
  );
}

