// Halftone renderer for the kit demo. Each cell averages the pixels it covers; dot size follows darkness.
export type DotShape = "circle" | "square";
export interface Look { cols: number; rows: number; dot: DotShape; ink: string; paper: string; invert: boolean; grid: boolean; background: boolean }

export function sample(): HTMLCanvasElement {
  const w = 800, h = 600, c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#2b2d6e"); g.addColorStop(.5, "#e0566b"); g.addColorStop(1, "#ffd27a");
  x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = "#fff2b0"; x.beginPath(); x.arc(w * .62, h * .6, h * .2, 0, 7); x.fill();
  x.fillStyle = "#2a1a24"; x.beginPath(); x.moveTo(0, h * .75); x.lineTo(w * .22, h * .55); x.lineTo(w * .45, h * .74); x.lineTo(w * .7, h * .5); x.lineTo(w, h * .72); x.lineTo(w, h); x.lineTo(0, h); x.fill();
  return c;
}

/** Darkness 0..1 per cell, cropping the source to fill the cols×rows frame from its centre. */
export function cells(src: HTMLCanvasElement, cols: number, rows: number): Float32Array {
  const iw = src.width, ih = src.height, px = src.getContext("2d")!.getImageData(0, 0, iw, ih).data;
  const s = Math.max(cols / iw, rows / ih), ox = (cols - iw * s) / 2, oy = (rows - ih * s) / 2, out = new Float32Array(cols * rows);
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    const x0 = Math.max(0, Math.floor((cx - ox) / s)), x1 = Math.min(iw, Math.ceil((cx + 1 - ox) / s));
    const y0 = Math.max(0, Math.floor((cy - oy) / s)), y1 = Math.min(ih, Math.ceil((cy + 1 - oy) / s));
    let sum = 0, n = 0; const step = Math.max(1, Math.floor((x1 - x0) / 10));
    for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) { const i = (y * iw + x) * 4; sum += (px[i] * .2126 + px[i + 1] * .7152 + px[i + 2] * .0722) / 255; n++; }
    out[cy * cols + cx] = n ? 1 - sum / n : 0;
  }
  return out;
}

export function draw(cv: HTMLCanvasElement, d: Float32Array, L: Look, cell: number, dpr: number) {
  cv.width = Math.round(L.cols * cell * dpr); cv.height = Math.round(L.rows * cell * dpr);
  const x = cv.getContext("2d")!; x.scale(dpr, dpr);
  if (L.background) { x.fillStyle = L.paper; x.fillRect(0, 0, L.cols * cell, L.rows * cell); } else x.clearRect(0, 0, cv.width, cv.height);
  x.fillStyle = L.ink;
  for (let i = 0; i < d.length; i++) {
    const v = L.invert ? 1 - d[i] : d[i]; if (v < .03) continue;
    const cx = (i % L.cols + .5) * cell, cy = (Math.floor(i / L.cols) + .5) * cell, r = Math.sqrt(v) * cell * .5;
    x.beginPath(); if (L.dot === "circle") x.arc(cx, cy, r, 0, 7); else x.rect(cx - r, cy - r, r * 2, r * 2); x.fill();
  }
  if (L.grid) { x.strokeStyle = "rgba(0,0,0,.18)"; x.lineWidth = .5; for (let c = 0; c <= L.cols; c++) { x.beginPath(); x.moveTo(c * cell, 0); x.lineTo(c * cell, L.rows * cell); x.stroke(); } for (let r = 0; r <= L.rows; r++) { x.beginPath(); x.moveTo(0, r * cell); x.lineTo(L.cols * cell, r * cell); x.stroke(); } }
  return cv;
}

export function svg(d: Float32Array, L: Look): string {
  let b = "";
  for (let i = 0; i < d.length; i++) {
    const v = L.invert ? 1 - d[i] : d[i]; if (v < .03) continue;
    const cx = i % L.cols + .5, cy = Math.floor(i / L.cols) + .5, r = +(Math.sqrt(v) * .5).toFixed(3);
    b += L.dot === "circle" ? `<circle cx="${cx}" cy="${cy}" r="${r}"/>` : `<rect x="${+(cx - r).toFixed(3)}" y="${+(cy - r).toFixed(3)}" width="${r * 2}" height="${r * 2}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.cols} ${L.rows}" width="${L.cols * 20}" height="${L.rows * 20}">${L.background ? `<rect width="${L.cols}" height="${L.rows}" fill="${L.paper}"/>` : ""}<g fill="${L.ink}">${b}</g></svg>`;
}
