/* Mosaic engine: image → true-colour brick mosaic with an optional brick frame.
   Ported from the locked UX prototype (docs/mock/brick-mosaic-ux.html, D11). Pure functions, no React.
   Colours here are brick content (LEGO-like frame colours), not interface colours. */

export const FORMATS = [["original", "Original", null], ["1:1", "1:1", 1], ["4:5", "4:5", 4 / 5], ["3:4", "3:4", 3 / 4], ["9:16", "9:16", 9 / 16], ["16:9", "16:9", 16 / 9]] as const;
export type Format = typeof FORMATS[number][0];
export const DETAILS = [32, 64, 96, 128] as const;
export type Detail = typeof DETAILS[number];

export const FRAMES = [["none", "None", null], ["red", "Red", "#E3000B"], ["yellow", "Yellow", "#FFD500"], ["blue", "Blue", "#006CB7"], ["green", "Green", "#00A651"],
  ["black", "Black", "#0A0D12"], ["white", "White", "#F5F5F5"], ["mixed", "Mixed", null], ["custom", "Custom", null]] as const;
export type FrameId = typeof FRAMES[number][0];
export type FrameStyle = "tiles" | "bricks" | "classic";

export interface Look {
  format: Format; detail: Detail; fill: boolean; fx: number; fy: number;
  studs: boolean; grid: boolean;
  frame: FrameId; frameCustom: string; frameW: 1 | 2 | 3 | 4; frameStyle: FrameStyle; mat: boolean;
}
export interface Pixels { w: number; h: number; canvas: HTMLCanvasElement; data: Uint8ClampedArray }
export interface Grid { w: number; h: number; rgb: [number, number, number][]; hex: string[] }

const STUD_CM = 0.8;
const MAT = "#F4F2EC";
const MIXED = ["#C91A09", "#F2CD37", "#0055BF", "#237841", "#FE8A18", "#E4ADC8", "#9FC3E9", "#BBE90B", "#FFFFFF", "#A0A5A9", "#3F3691", "#36AEBF"];
const BG: [number, number, number] = [5, 19, 29];   // darkest brick, fills empty space in "fit" mode

const hex2rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const toHex = (c: number[]) => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("").toUpperCase();
const shade = (rgb: number[], a: number) => rgb.map(v => Math.max(0, Math.min(255, Math.round(a > 0 ? v + (255 - v) * a : v * (1 + a)))));
const rgbCss = (c: number[]) => `rgb(${c.join(",")})`;

export const frameHex = (L: Look) => L.frame === "custom" ? L.frameCustom : L.frame === "mixed" ? "#C91A09" : (FRAMES.find(f => f[0] === L.frame)?.[2] ?? null);
const frameK = (w: number, h: number) => Math.max(1, Math.round(Math.max(w, h) / 40));     // one frame stud = k mosaic studs
const frameB = (L: Look, w: number, h: number) => frameHex(L) ? L.frameW * frameK(w, h) : 0;
const matW = (L: Look, w: number, h: number) => L.mat && frameHex(L) ? Math.max(2, Math.round(Math.max(w, h) * .07)) : 0;
const pieceHex = (L: Look, i: number, fh: string) => L.frame === "mixed" ? MIXED[(i * 7 + 3) % MIXED.length] : fh;
/** Total border (frame + mat) in studs on each side. */
export const border = (L: Look, w: number, h: number) => frameB(L, w, h) + matW(L, w, h);

/** Mosaic size in bricks: `detail` along the long side. */
export function dims(L: Look, src: { w: number; h: number }) {
  let r: number = L.format === "original" ? src.w / src.h : FORMATS.find(f => f[0] === L.format)![2]!;
  if (!isFinite(r) || r <= 0) r = 1;
  const D = L.detail;
  return r >= 1 ? { w: D, h: Math.max(8, Math.round(D / r)) } : { w: Math.max(8, Math.round(D * r)), h: D };
}

/** Where the source sits inside the mosaic, in stud units. Fill crops (and can pan); fit letterboxes. */
export function place(L: Look, px: Pixels, w: number, h: number) {
  const iw = px.canvas.width, ih = px.canvas.height;
  const s = L.fill ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
  const dw = iw * s, dh = ih * s;
  return { s, ox: (w - dw) * L.fx, oy: (h - dh) * L.fy, dw, dh, canPanX: dw - w > .5, canPanY: dh - h > .5 };
}

/** True colour: every brick keeps the average colour of the area it covers. */
export function compute(L: Look, px: Pixels): Grid {
  const { w, h } = dims(L, px), pl = place(L, px, w, h), iw = px.canvas.width, ih = px.canvas.height, d = px.data;
  const rgb: [number, number, number][] = [], hex: string[] = [];
  for (let cy = 0; cy < h; cy++) for (let cx = 0; cx < w; cx++) {
    const x0 = (cx - pl.ox) / pl.s, x1 = (cx + 1 - pl.ox) / pl.s, y0 = (cy - pl.oy) / pl.s, y1 = (cy + 1 - pl.oy) / pl.s;
    const sx0 = Math.max(0, Math.floor(x0)), sx1 = Math.min(iw, Math.ceil(x1)), sy0 = Math.max(0, Math.floor(y0)), sy1 = Math.min(ih, Math.ceil(y1));
    let c = BG;
    if (sx1 > sx0 && sy1 > sy0) {
      let r = 0, g = 0, b = 0, n = 0; const step = Math.max(1, Math.floor((sx1 - sx0) / 12));
      for (let y = sy0; y < sy1; y += step) for (let x = sx0; x < sx1; x += step) { const i = (y * iw + x) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      c = [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
    }
    rgb.push(c); hex.push(toHex(c));
  }
  return { w, h, rgb, hex };
}

export function readout(g: Grid): [string, string] {
  return [`${g.w} × ${g.h} bricks · ${(g.w * STUD_CM).toFixed(1)} × ${(g.h * STUD_CM).toFixed(1)} cm`, `${(g.w * g.h).toLocaleString("en")} bricks in total`];
}

// Frame pieces in stud units. tiles: smooth 1-deep runs, staggered. bricks: 2-deep bricks where the
// thickness allows, staggered. classic: one smooth piece per side (studs drawn along the top).
interface Piece { x: number; y: number; w: number; h: number; top?: boolean }
function framePieces(W: number, H: number, B: number, style: FrameStyle, k: number): Piece[] {
  const t: Piece[] = [];
  if (style === "classic") return [{ x: 0, y: 0, w: W, h: B, top: true }, { x: 0, y: H - B, w: W, h: B }, { x: 0, y: B, w: B, h: H - 2 * B }, { x: W - B, y: B, w: B, h: H - 2 * B }];
  const run = (n: number, off: boolean) => {
    const out: number[] = []; let left = n;
    if (off && left > 2 * k) { out.push(2 * k); left -= 2 * k; }
    while (left >= 6 * k) { out.push(4 * k); left -= 4 * k; }
    if (left > 4 * k) { const a = Math.ceil(left / 2); out.push(a, left - a); left = 0; }
    if (left > 0) out.push(left);
    return out;
  };
  const groups: [number, number][] = []; let r = 0;
  while (r < B) { const d = Math.min(B - r, style === "bricks" && B - r >= 2 * k ? 2 * k : k); groups.push([r, d]); r += d; }
  groups.forEach(([r, d], gi) => {
    for (const y of [r, H - r - d]) { let x = 0; for (const L of run(W, gi % 2 === 1)) { t.push({ x, y, w: L, h: d }); x += L; } }
    for (const x of [r, W - r - d]) { let y = B; for (const L of run(H - 2 * B, gi % 2 === 0)) { t.push({ x, y, w: d, h: L }); y += L; } }
  });
  return t;
}

function stud(x: CanvasRenderingContext2D, cx: number, cy: number, s: number, c: number[]) {
  const r = s * .32;
  x.fillStyle = rgbCss(shade(c, -.28)); x.beginPath(); x.arc(cx + s * .05, cy + s * .07, r, 0, 7); x.fill();
  const g = x.createRadialGradient(cx - r * .35, cy - r * .4, r * .1, cx, cy, r);
  g.addColorStop(0, rgbCss(shade(c, .35))); g.addColorStop(1, rgbCss(c)); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
}

/** Draw the mosaic (and its frame, unless `withFrame` is false) at `s` px per brick. */
export function draw(cv: HTMLCanvasElement, g: Grid, L0: Look, s: number, dpr: number, withFrame = true): HTMLCanvasElement {
  const L = withFrame ? L0 : { ...L0, frame: "none" as const };
  const { w, h, rgb } = g, fh = frameHex(L), F = frameB(L, w, h), M = matW(L, w, h), B = F + M;
  cv.width = Math.round((w + 2 * B) * s * dpr); cv.height = Math.round((h + 2 * B) * s * dpr);
  const x = cv.getContext("2d")!; x.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (fh) {
    const W = w + 2 * B, H = h + 2 * B, k = frameK(w, h), G = Math.max(1, s * k * .07);
    x.fillStyle = rgbCss(shade(hex2rgb(fh), -.45)); x.fillRect(0, 0, W * s, H * s);
    framePieces(W, H, F, L.frameStyle, k).forEach((t, i) => {
      const c = hex2rgb(pieceHex(L, i, fh)), X = t.x * s + G / 2, Y = t.y * s + G / 2, TW = t.w * s - G, TH = t.h * s - G, hz = t.w >= t.h;
      if (L.frameStyle === "bricks") {
        x.fillStyle = rgbCss(c); x.fillRect(X, Y, TW, TH);
        x.fillStyle = rgbCss(shade(c, -.18)); x.fillRect(X, Y + TH - Math.max(1, G * .7), TW, Math.max(1, G * .7));
        for (let yy = t.y; yy + k <= t.y + t.h; yy += k) for (let xx = t.x; xx + k <= t.x + t.w; xx += k) stud(x, (xx + k / 2) * s, (yy + k / 2) * s, s * k, c);
        return;
      }
      const gr = hz ? x.createLinearGradient(0, Y, 0, Y + TH) : x.createLinearGradient(X, 0, X + TW, 0), span = hz ? TH : TW;
      gr.addColorStop(0, rgbCss(shade(c, .22))); gr.addColorStop(Math.min(.18, s * k * .9 / span), rgbCss(c));
      gr.addColorStop(Math.max(.82, 1 - s * k * .9 / span), rgbCss(c)); gr.addColorStop(1, rgbCss(shade(c, -.18)));
      x.fillStyle = gr; x.fillRect(X, Y, TW, TH);
      x.fillStyle = "rgba(255,255,255,.28)";
      if (hz) x.fillRect(X + G, Y + G * .6, TW - 2 * G, Math.max(1, G * .6)); else x.fillRect(X + G * .6, Y + G, Math.max(1, G * .6), TH - 2 * G);
      if (t.top) { const n = Math.max(2, Math.round(t.w / (t.h * 2.6))), gap = t.w / n; for (let q = 0; q < n; q++) stud(x, gap * (q + .5) * s, t.h * s * .5, t.h * s * 1.05, c); }
    });
    if (M) { x.fillStyle = MAT; x.fillRect(F * s, F * s, (W - 2 * F) * s, (H - 2 * F) * s); x.fillStyle = "rgba(0,0,0,.18)"; x.fillRect(F * s, F * s, (W - 2 * F) * s, Math.max(1, s * .15)); }
    x.fillStyle = "rgba(0,0,0,.4)"; x.fillRect(B * s - 1, B * s - 1, w * s + 2, h * s + 2);
  }
  // bricks on integer device-pixel edges: no hairline seams
  x.setTransform(1, 0, 0, 1, 0, 0);
  const o = B * s * dpr, E = (v: number) => Math.round(o + v * s * dpr);
  for (let yy = 0; yy < h; yy++) { const Y0 = E(yy), Y1 = E(yy + 1); for (let xx = 0; xx < w; xx++) { const X0 = E(xx); x.fillStyle = rgbCss(rgb[yy * w + xx]); x.fillRect(X0, Y0, E(xx + 1) - X0, Y1 - Y0); } }
  x.setTransform(dpr, 0, 0, dpr, B * s * dpr, B * s * dpr);
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
    const p = rgb[yy * w + xx];
    if (L.studs && s >= 4) {
      const cx = xx * s + s / 2, cy = yy * s + s / 2, r = s * .32;
      x.fillStyle = "rgba(0,0,0,.22)"; x.beginPath(); x.arc(cx + s * .05, cy + s * .06, r, 0, 7); x.fill();
      x.fillStyle = rgbCss(p.map(v => Math.min(255, v + 22))); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
    }
    if (L.grid) { x.strokeStyle = "rgba(0,0,0,.28)"; x.lineWidth = .5; x.strokeRect(xx * s, yy * s, s, s); }
  }
  return cv;
}

/** SVG mirrors the canvas: bricks, studs (one shared symbol), grid lines, frame with seams, studs and mat. Units are studs. */
export function svg(g: Grid, L0: Look, withFrame = true): string {
  const L = withFrame ? L0 : { ...L0, frame: "none" as const };
  const { w, h, hex } = g, fh = frameHex(L), F = frameB(L, w, h), M = matW(L, w, h), B = F + M, W = w + 2 * B, H = h + 2 * B, k = frameK(w, h);
  const n = (v: number) => +v.toFixed(3);
  const use = (x: number, y: number, z = 1) => z === 1 ? `<use href="#s" x="${n(x)}" y="${n(y)}"/>` : `<use href="#s" transform="translate(${n(x)} ${n(y)}) scale(${n(z)})"/>`;
  const defs = `<defs><radialGradient id="hl" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></radialGradient>` +
    `<symbol id="s" viewBox="0 0 1 1" width="1" height="1" overflow="visible"><circle cx=".55" cy=".56" r=".32" fill="#000" fill-opacity=".22"/><circle cx=".5" cy=".5" r=".32" fill="url(#hl)"/></symbol></defs>`;
  let f = "";
  if (fh) {
    f = `<rect width="${W}" height="${H}" fill="${rgbCss(shade(hex2rgb(fh), -.45))}"/>`;
    const gap = .07 * k;
    framePieces(W, H, F, L.frameStyle, k).forEach((t, i) => {
      f += `<rect x="${n(t.x + gap / 2)}" y="${n(t.y + gap / 2)}" width="${n(t.w - gap)}" height="${n(t.h - gap)}" fill="${pieceHex(L, i, fh)}"/>`;
      if (L.frameStyle === "bricks") for (let yy = t.y; yy + k <= t.y + t.h; yy += k) for (let xx = t.x; xx + k <= t.x + t.w; xx += k) f += use(xx, yy, k);
      if (t.top) { const q = Math.max(2, Math.round(t.w / (t.h * 2.6))), sp = t.w / q, z = t.h * 1.05; for (let j = 0; j < q; j++) f += use(sp * (j + .5) - z / 2, t.h * .5 - z / 2, z); }
    });
    if (M) f += `<rect x="${F}" y="${F}" width="${w + 2 * M}" height="${h + 2 * M}" fill="${MAT}"/>`;
    f += `<rect x="${B - .06}" y="${B - .06}" width="${w + .12}" height="${h + .12}" fill="#000" fill-opacity=".4"/>`;
  }
  let r = ""; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) r += `<rect x="${x + B}" y="${y + B}" width="1" height="1" fill="${hex[y * w + x]}"/>`;
  let st = ""; if (L.studs) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) st += use(x + B, y + B);
  let gl = ""; if (L.grid) { for (let x = 0; x <= w; x++) gl += `M${x + B} ${B}v${h}`; for (let y = 0; y <= h; y++) gl += `M${B} ${y + B}h${w}`; gl = `<path d="${gl}" stroke="#000" stroke-opacity=".28" stroke-width=".04" fill="none"/>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 20}" height="${H * 20}">${defs}<g shape-rendering="crispEdges">${f}${r}</g>${st}${gl}</svg>`;
}

/** The built-in sample: a sunset drawn in code, so first open needs no download. */
export function sampleCanvas() {
  const w = 800, h = 600, c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#2b2d6e"); g.addColorStop(.45, "#e0566b"); g.addColorStop(.7, "#ffb347"); g.addColorStop(1, "#ffd27a");
  x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = "#fff2b0"; x.beginPath(); x.arc(w * .62, h * .62, h * .18, 0, 7); x.fill();
  x.fillStyle = "#3a1f2b"; x.beginPath(); x.moveTo(0, h * .72); x.lineTo(w * .18, h * .55); x.lineTo(w * .34, h * .7); x.lineTo(w * .5, h * .5); x.lineTo(w * .72, h * .74); x.lineTo(w * .88, h * .6); x.lineTo(w, h * .7); x.lineTo(w, h); x.lineTo(0, h); x.fill();
  x.fillStyle = "#1b1020"; x.fillRect(0, h * .86, w, h * .14);
  return c;
}

const ADJ = ["wobbly", "sleepy", "cheeky", "fuzzy", "jolly", "grumpy", "sneaky", "bouncy", "dizzy", "sunny", "salty", "spicy", "crunchy", "squishy", "breezy", "cosmic", "tiny", "mighty", "clumsy", "fancy", "giddy", "lumpy", "nifty", "peppy", "quirky", "rowdy", "snazzy", "toasty", "wonky", "zesty"];
const NOUN = ["otter", "noodle", "pickle", "walrus", "penguin", "muffin", "waffle", "llama", "goose", "taco", "narwhal", "panda", "dumpling", "biscuit", "pigeon", "wombat", "yeti", "pretzel", "mango", "badger", "turnip", "gecko", "donut", "raccoon", "puffin", "sloth", "falafel", "octopus", "hamster", "kiwi"];
const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];
/** Playful name for unnamed work (D14): mosaic-wobbly-otter. */
export const funnyName = () => `mosaic-${pick(ADJ)}-${pick(NOUN)}`;
