// Saving and opening files: File System Access where the browser has it, plain download otherwise,
// and the claude.ai viewer's download capability when running as a preview artifact.

export interface FileType { description: string; accept: Record<string, string[]> }
type Handle = { createWritable(): Promise<{ write(b: Blob): Promise<void>; close(): Promise<void> }> };
type ClaudeDownloads = { save(r: { filename: string; data: Blob }): Promise<unknown> };
declare global {
  interface Window {
    showSaveFilePicker?: (o: { suggestedName: string; types: FileType[] }) => Promise<Handle>;
    claude?: { use?: (name: string) => Promise<unknown> };
  }
}

export type SaveResult = "saved" | "cancelled";
const handles = new Map<string, Handle>();

/** Save a file. Pass `handleKey` to keep writing to the same file after the first save (Save, not Save As). */
export async function saveFile(name: string, blob: Blob, type: FileType, handleKey?: string): Promise<SaveResult> {
  const dl = (await window.claude?.use?.("downloads").catch(() => null)) as ClaudeDownloads | null;
  if (dl) {
    try { await dl.save({ filename: name.replace(/\.(brick|bricks|memo)$/, ".$1.json"), data: blob }); return "saved"; }
    catch (e) { if ((e as { code?: string })?.code === "declined") return "cancelled"; throw e; }
  }
  if (window.showSaveFilePicker && !new URLSearchParams(location.search).has("nopicker")) {
    try {
      const h = (handleKey && handles.get(handleKey)) || await window.showSaveFilePicker({ suggestedName: name, types: [type] });
      const w = await h.createWritable(); await w.write(blob); await w.close();
      if (handleKey) handles.set(handleKey, h);
      return "saved";
    } catch (e) { if ((e as Error).name === "AbortError") return "cancelled"; /* fall through to download */ }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return "saved";
}

export const forgetHandle = (key: string) => handles.delete(key);

/** Ask the viewer for one file. Resolves null if they close the picker. */
export function pickFile(accept: string): Promise<File | null> {
  return new Promise(res => {
    const i = document.createElement("input"); i.type = "file"; i.accept = accept;
    i.onchange = () => res(i.files?.[0] ?? null);
    i.addEventListener("cancel", () => res(null));
    i.click();
  });
}

export const canvasToBlob = (c: HTMLCanvasElement, type = "image/png", q?: number) =>
  new Promise<Blob>((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error("Could not encode image")), type, q));

/** Read an image file into a canvas no larger than `maxSide`, keeping its original size for display. */
export function readImage(file: File, maxSide = 1200): Promise<{ name: string; w: number; h: number; canvas: HTMLCanvasElement; large: boolean }> {
  return new Promise((res, rej) => {
    if (!file.type.startsWith("image/")) return rej(new Error(`“${file.name}” isn’t an image. Try a JPG, PNG or WebP.`));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxSide / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const x = c.getContext("2d")!; x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res({ name: file.name.replace(/\.[^.]+$/, ""), w: img.width, h: img.height, canvas: c, large: Math.max(img.width, img.height) > 4000 });
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error(`Couldn’t read “${file.name}”. It may be damaged or an unsupported format.`)); };
    img.src = url;
  });
}
