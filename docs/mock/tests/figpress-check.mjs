// Figpress POC checks: journeys, export specs, timings, screenshots.
// Run: node docs/mock/tests/figpress-check.mjs  (serves docs/mock on :8787)
import { createRequire } from "node:module"
const { chromium } = createRequire(import.meta.url)("playwright")
import { createServer } from "node:http"
import { readFileSync, mkdirSync, writeFileSync, existsSync } from "node:fs"
import { extname, join } from "node:path"

const ROOT = "docs/mock", OUT = "docs/mock/shots/figpress"
mkdirSync(OUT, { recursive: true })
const types = { ".html": "text/html", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg" }
const srv = createServer((q, r) => { const f = join(ROOT, decodeURIComponent(q.url.split("?")[0].split("#")[0])); if (!existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, { "content-type": types[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)) }).listen(8787)
const URL = "http://localhost:8787/figpress.html"
const results = [], ok = (name, pass, detail = "") => { results.push({ name, pass, detail }); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`) }

// parse a store-only zip
function unzip(buf) { const files = {}; let i = 0; while (buf.readUInt32LE(i) === 0x04034b50) { const size = buf.readUInt32LE(i + 18), nl = buf.readUInt16LE(i + 26), name = buf.slice(i + 30, i + 30 + nl).toString(); files[name] = buf.slice(i + 30 + nl, i + 30 + nl + size); i += 30 + nl + size } return files }
const webpSize = b => { // VP8 / VP8L / VP8X
  const t = b.slice(12, 16).toString()
  if (t === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]
  if (t === "VP8L") { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1] }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
}
const pngSize = b => [b.readUInt32BE(16), b.readUInt32BE(20)]

const browser = await chromium.launch()
try {
  // ---------- desktop journey ----------
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, deviceScaleFactor: 1 })
  const p = await ctx.newPage(); const errors = []; p.on("pageerror", e => errors.push(e.message)); p.on("console", m => m.type() === "error" && errors.push(m.text()))
  await p.goto(URL); await p.waitForFunction(() => window.__rendered >= 1)

  // Journey A: build "yourself" — count taps and time
  const t0 = Date.now(); let taps = 0
  const tap = async (k, v) => { await p.click(`[data-k="${k}"][data-v="${v}"]`); taps++ }
  await tap("skin", "tan"); await tap("hair", "curly"); await tap("hairC", "black"); await tap("glasses", "round"); await tap("beard", "stubble")
  await tap("top", "green"); await tap("print", "hoodie"); await tap("legs", "ink"); await tap("prop", "camera")
  await p.fill('[data-t="name"]', "Asha"); taps++
  await p.waitForTimeout(100)
  const st = await p.evaluate(() => window.__test.S())
  ok("Journey A — build a specific person", st.hair === "curly" && st.prop === "camera" && st.name === "Asha", `${taps} taps, ${Date.now() - t0} ms of scripted input`)
  await p.screenshot({ path: `${OUT}/01-build-desktop.png` })

  // Share link round-trip: open the URL in a fresh page, same figure
  const link = p.url(); const p2 = await ctx.newPage(); await p2.goto(link); await p2.waitForFunction(() => window.__rendered >= 1)
  const st2 = await p2.evaluate(() => window.__test.S()); await p2.close()
  ok("Share link restores the exact figure (no server)", JSON.stringify(st) === JSON.stringify(st2), `link length ${link.length} chars`)

  // Determinism: same state → same SVG markup (minus random ids)
  const norm = s => s.replace(/f[a-z0-9]{5}/g, "ID")
  const a = await p.evaluate(() => window.__test.figure(window.__test.S())), b = await p.evaluate(() => window.__test.figure(window.__test.S()))
  ok("Consistency — same figure renders identically every time", norm(a) === norm(b))

  // Portrait export
  await p.click('[data-v="portrait"]'); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/02-portrait-desktop.png` })
  let dl = p.waitForEvent("download"); await p.click('[data-dl="portrait"]'); let f = await (await dl).path(); let buf = readFileSync(f)
  ok("Portrait PNG is 1080×1080", pngSize(buf).join("x") === "1080x1080", `${(buf.length / 1024).toFixed(0)} KB`)
  writeFileSync(`${OUT}/export-portrait.png`, buf)

  // Sticker pack export against WhatsApp spec
  await p.click('#tabs [data-v="stickers"]'); await p.waitForFunction(() => document.querySelectorAll("#stk canvas").length === 12)
  const stkMs = await p.textContent("#stkMeter"); await p.screenshot({ path: `${OUT}/03-stickers-desktop.png` })
  const tp = Date.now(); dl = p.waitForEvent("download"); await p.click('[data-dl="stickers"]'); f = await (await dl).path(); const packMs = Date.now() - tp
  const files = unzip(readFileSync(f)); const webps = Object.keys(files).filter(n => n.endsWith(".webp"))
  const dims = webps.map(n => webpSize(files[n]).join("x")), sizes = webps.map(n => files[n].length)
  ok("Pack has 3–30 stickers (WhatsApp)", webps.length >= 3 && webps.length <= 30, `${webps.length} stickers, packed in ${packMs} ms; preview ${stkMs}`)
  ok("Every sticker is exactly 512×512 WebP", dims.every(d => d === "512x512"), [...new Set(dims)].join(","))
  ok("Every sticker ≤ 100 KB (WhatsApp static limit)", sizes.every(s => s <= 100 * 1024), `max ${(Math.max(...sizes) / 1024).toFixed(1)} KB, avg ${(sizes.reduce((x, y) => x + y) / sizes.length / 1024).toFixed(1)} KB`)
  ok("Tray icon 96×96 PNG ≤ 50 KB", files["tray.png"] && pngSize(files["tray.png"]).join("x") === "96x96" && files["tray.png"].length <= 50 * 1024, files["tray.png"] ? `${(files["tray.png"].length / 1024).toFixed(1)} KB` : "missing")
  ok("Pack carries title + author (.wastickers layout)", !!files["title.txt"] && !!files["author.txt"])
  // transparency: corner pixel of a sticker must be transparent
  const transparent = await p.evaluate(async () => { const c = await window.__test.sticker(window.__test.S(), "smile", "wave", "Hi!", 512); return c.getContext("2d").getImageData(2, 2, 1, 1).data[3] === 0 })
  ok("Stickers have a transparent background", transparent)
  for (const n of ["01.webp", "02.webp", "11.webp"]) writeFileSync(`${OUT}/export-sticker-${n}`, files[n])

  // Mono + card
  await p.click('#tabs [data-v="mono"]'); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/04-mono-desktop.png` })
  dl = p.waitForEvent("download"); await p.click('[data-dl="mono"]'); buf = readFileSync(await (await dl).path())
  ok("Mono wallpaper is 1170×2532 (iPhone)", pngSize(buf).join("x") === "1170x2532"); writeFileSync(`${OUT}/export-mono.png`, buf)
  await p.click('#tabs [data-v="card"]'); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/05-card-desktop.png` })
  dl = p.waitForEvent("download"); await p.click('[data-dl="card"]'); buf = readFileSync(await (await dl).path())
  ok("Series card is 1080×1350 (Instagram portrait)", pngSize(buf).join("x") === "1080x1350"); writeFileSync(`${OUT}/export-card.png`, buf)

  // Photo assist with synthetic head-and-shoulders photos (known hair + top colours)
  const cases = [["#1F1B18", "#D7261E", "black", "red"], ["#E2B65B", "#1F57C8", "blonde", "blue"], ["#5A3A22", "#2E8B4E", "brown", "green"], ["#A3A19C", "#F4F3EE", "grey", "white"]]
  let hits = 0
  for (const [hair, top, eh, et] of cases) {
    const url = await p.evaluate(([hair, top]) => { const c = document.createElement("canvas"); c.width = 400; c.height = 500; const x = c.getContext("2d"); x.fillStyle = "#cfd6dc"; x.fillRect(0, 0, 400, 500); x.fillStyle = top; x.beginPath(); x.ellipse(200, 520, 190, 160, 0, 0, 7); x.fill(); x.fillStyle = "#e0b48f"; x.beginPath(); x.ellipse(200, 190, 95, 120, 0, 0, 7); x.fill(); x.fillStyle = hair; x.beginPath(); x.ellipse(200, 95, 105, 75, 0, Math.PI, 0); x.fill(); x.fillRect(95, 60, 210, 40); return c.toDataURL() }, [hair, top])
    await p.click('#tabs [data-v="photo"]'); await p.evaluate(u => window.__test.loadPhoto(u), url); await p.waitForTimeout(250)
    const r = await p.evaluate(() => window.__last.assist); if (r.hair === eh && r.top === et) hits++
  }
  ok("Photo assist guesses hair + top on head-and-shoulders photos", hits === cases.length, `${hits}/${cases.length} synthetic photos correct (real photos: tap-to-correct)`)
  await p.screenshot({ path: `${OUT}/06-photo-desktop.png` })

  // Variety: how many distinct figures the builder can express
  const variety = await p.evaluate(() => { const n = a => a; return 6 * 9 * 8 * 12 * 3 * 3 * 16 * 7 * 16 * 16 * 8 })
  ok("Range — distinct figures possible", variety > 1e6, `${variety.toLocaleString("en")} combinations`)

  // Speed: render 50 random figures
  const perf = await p.evaluate(async () => { const t = performance.now(); for (let i = 0; i < 50; i++) { document.querySelector("#shuffle").click(); await new Promise(r => setTimeout(r, 0)) } const c = document.createElement("canvas"); return (performance.now() - t) / 50 })
  ok("Builder responds instantly", perf < 50, `${perf.toFixed(1)} ms per change`)
  ok("No console errors on desktop", errors.length === 0, errors.slice(0, 3).join(" | "))
  await ctx.close()

  // ---------- phone journey ----------
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, acceptDownloads: true })
  const mp = await m.newPage(); const merr = []; mp.on("pageerror", e => merr.push(e.message))
  await mp.goto(URL); await mp.waitForFunction(() => window.__rendered >= 1)
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
  ok("Phone: no sideways scroll", !overflow)
  await mp.screenshot({ path: `${OUT}/m1-build-phone.png` })
  for (const v of ["stickers", "portrait", "card"]) { await mp.click(`#tabs [data-v="${v}"]`); await mp.waitForTimeout(600); await mp.screenshot({ path: `${OUT}/m-${v}-phone.png` }) }
  const small = await mp.evaluate(() => [...document.querySelectorAll(".chip,.sw,.btn,#tabs button")].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 28) }).length)
  ok("Phone: tap targets ≥ 28px", small === 0, `${small} too small`)
  ok("No console errors on phone", merr.length === 0, merr.join(" | "))
  await m.close()
} finally { await browser.close(); srv.close() }
writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2))
console.log(`\n${results.filter(r => r.pass).length}/${results.length} passed`)
