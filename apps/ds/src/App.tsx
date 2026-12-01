import { useEffect, useState, type ReactNode } from "react";
import { useTheme } from "@d52/kit";
import {
  Button, Card, Chip, ChipGroup, Crosshairs, Group, IconCheck, IconCopy, IconRedo, IconTheme, IconUndo, Note,
  RatioIcon, Ruler, Select, Swatch, Switch, SwitchRow,
} from "@d52/ui";

/* D52 Tools — design system. Internal reference: every token and every component the tools use, live. */

const TOKENS = [
  ["background", "Page and canvas"], ["surface", "Cards, hover"], ["foreground", "Text, selected chips"], ["muted", "Labels, helper text"],
  ["line", "Borders, dot grid"], ["tick", "Rulers, crosshairs"], ["accent", "Signal: primary action, large type"], ["accent-soft", "Signal, quiet"],
  ["accent-foreground", "Text on Signal"], ["index", "Card numbers"],
] as const;
const BRAND = [["signal", "#E8480C"], ["ink", "#111210"], ["paper", "#F1EFE9"]] as const;
const SPACE = [["1", 4], ["2", 8], ["3", 12], ["4", 16], ["6", 24]] as const;
const SIZES = [["control-h", "36px", "Buttons, selects, rows"], ["ruler", "24px", "Canvas rulers"], ["sidebar-w", "384px", "Generator sidebar"], ["dot grid", "16px", "Background pitch"], ["radius", "0", "Square everywhere; round only for the FAB and finish swatches"]] as const;

/* -------- layout helpers (same rhythm as the d52.studio Foundations page) -------- */
function Section({ n, kicker, title, children }: { n: string; kicker: string; title: string; children: ReactNode }) {
  return (
    <section id={title.toLowerCase().replace(/\s+/g, "-")} className="mt-24 first:mt-0">
      <p className="label">© {n} {kicker}</p>
      <h2 className="mt-3 text-[48px] font-bold leading-none tracking-[-0.03em]">{title}</h2>
      <div className="mt-8">{children}</div>
    </section>
  );
}
function Row({ name, spec, children }: { name: string; spec?: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-3 border-t border-line py-5 md:grid-cols-[240px_1fr] md:gap-8">
      <div><p className="mono-ui">{name}</p>{spec && <p className="label mt-1 normal-case tracking-normal">{spec}</p>}</div>
      <div className="flex min-w-0 flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}
const Caption = ({ children }: { children: ReactNode }) => <span className="label block">{children}</span>;

/* -------- Working Order icons (stroke 2, 16px) -------- */
const I = ({ d, children }: { d?: string; children?: ReactNode }) =>
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{d ? <path d={d} /> : children}</svg>;
const WO_ICONS: [string, ReactNode][] = [
  ["calendar", <I><rect x="3" y="5" width="18" height="16" /><path d="M3 10h18M8 3v4M16 3v4" /></I>],
  ["machine", <I><rect x="3" y="9" width="18" height="11" rx="1" /><path d="M7 9V4h10v5M7 13h1M11 13h2M16 13h1M8 17h8" /></I>],
  ["bin", <I d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6" />],
  ["sound on", <I><path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /></I>],
  ["sound off", <I><path d="M11 5 6 9H2v6h4l5 4z" /><path d="m22 9-6 6M16 9l6 6" /></I>],
  ["typewriter", <I d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" />],
  ["computer", <I d="M4 7l5 5-5 5M12 19h8" />],
  ["keyboard", <I><rect x="2" y="6" width="20" height="13" rx="1" /><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 15h10" /></I>],
];

function useResolved(names: readonly string[], theme: string) {
  const [v, setV] = useState<Record<string, string>>({});
  useEffect(() => { const cs = getComputedStyle(document.documentElement); setV(Object.fromEntries(names.map(n => [n, cs.getPropertyValue(`--${n}`).trim()]))); }, [names, theme]);
  return v;
}

export function App() {
  const { theme, toggle } = useTheme();
  const vals = useResolved(TOKENS.map(t => t[0]), theme);
  const [chip, setChip] = useState<"fit" | "fill" | "tile">("fit");
  const [ratio, setRatio] = useState<string>("4:3");
  const [color, setColor] = useState("signal");
  const [sw, setSw] = useState(true), [sw2, setSw2] = useState(false), [frame, setFrame] = useState(true);
  const [machine, setMachine] = useState(false), [room, setRoom] = useState(1), [finish, setFinish] = useState("orange");
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform), cmd = isMac ? "⌘" : "Ctrl", plus = isMac ? "" : "+";

  return (
    <div className="mx-auto max-w-[1296px] px-6 pb-32 pt-16 md:px-[72px]">
      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <span className="label">D52.Studio · Tools · Internal</span>
        <div className="flex items-center gap-2">
          <a href="../" className="label hover:text-foreground">← All tools</a>
          <Button icon onClick={toggle} aria-label={`Switch to ${theme === "ink" ? "Paper" : "Ink"}`} title="Theme"><IconTheme /></Button>
        </div>
      </div>
      <h1 className="mt-10 text-[clamp(48px,9vw,112px)] font-bold leading-[.95] tracking-[-0.04em]">D52 — Design system</h1>
      <p className="mt-6 max-w-[60ch] text-[16px] leading-6 text-muted">Tokens, type and every component the tools use, rendered from the shared kit. Square corners, mono labels, one Signal action per screen. Paper and Ink.</p>
      <nav className="mt-10 flex flex-wrap gap-x-5 gap-y-2">
        {["Colour", "Space", "Type", "Motion", "Buttons", "Chips", "Switches", "Inputs", "Cards", "Icons", "Canvas", "Patterns", "Machines", "Paper", "Tools"].map((s, i) =>
          <a key={s} href={`#${s.toLowerCase()}`} className="mono-ui text-muted hover:text-foreground"><span className="text-index">{String(i + 1).padStart(2, "0")}</span> {s}</a>)}
      </nav>

      <div className="mt-20">
        <Section n="01" kicker="Semantic — Paper / Ink, one source: tokens.json" title="Colour">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {TOKENS.map(([n, use]) => (
              <div key={n}>
                <div className="h-24 border border-line" style={{ background: `var(--${n})` }} />
                <p className="mono-ui mt-2">{n}</p>
                <p className="label mt-0.5 normal-case tracking-normal">{vals[n]} · {use}</p>
              </div>
            ))}
          </div>
          <p className="label mt-10">Brand — fixed in both themes</p>
          <div className="mt-4 flex flex-wrap gap-4">
            {BRAND.map(([n, hex]) => (
              <div key={n} className="w-[152px]"><div className="h-24 border border-line" style={{ background: hex }} /><p className="mono-ui mt-2">{n}</p><p className="label mt-0.5">{hex}</p></div>
            ))}
          </div>
          <p className="mt-6 max-w-[64ch] text-xs leading-5 text-muted">Signal is for the one primary action and for large type. Selected states invert (foreground fill); they never use Signal.</p>
        </Section>

        <Section n="02" kicker="4px base" title="Space">
          {SPACE.map(([k, px]) => (
            <div key={k} className="flex items-center gap-6 py-2"><span className="label w-12">{String(px).padStart(3, "0")}</span><span className="h-2 bg-accent" style={{ width: px * 8 }} /><span className="label">space-{k}</span></div>
          ))}
          <p className="label mt-10">Sizes</p>
          <div className="mt-3 max-w-[640px]">
            {SIZES.map(([n, v, use]) => (
              <div key={n} className="flex justify-between gap-4 border-t border-line py-2"><span className="mono-ui">{n}</span><span className="label normal-case tracking-normal">{use}</span><span className="mono-ui text-muted">:: {v}</span></div>
            ))}
          </div>
        </Section>

        <Section n="03" kicker="Scale — family · weight · size/line" title="Type">
          <Row name="display" spec="Inter Bold · clamp 48–112 / .95 · −0.04em"><span className="text-[64px] font-bold leading-none tracking-[-0.04em]">Working Order</span></Row>
          <Row name="title" spec="Inter Bold · 48/48 · −0.03em"><span className="text-[48px] font-bold leading-none tracking-[-0.03em]">Colour</span></Row>
          <Row name="wordmark" spec="Inter Bold · 16 on Signal"><span className="p-chip">Working Order</span></Row>
          <Row name="card title" spec="Inter Semibold · 15 · −0.02em"><span className="text-[15px] font-semibold tracking-[-0.02em]">Frame and colours</span></Row>
          <Row name="body" spec="Inter Regular · 14/21 (text-sm)"><span className="text-sm">Open one, make something, save it to your computer.</span></Row>
          <Row name="helper" spec="Inter Regular · 12/18 · muted"><span className="text-xs leading-normal text-muted">Two lines at most. Says what the control does, not how.</span></Row>
          <Row name="label" spec="JetBrains Mono 500 · 11 · upper · +0.04em · muted"><span className="label">Download format</span></Row>
          <Row name="mono-ui" spec="JetBrains Mono 500 · 11 · upper · +0.04em"><span className="mono-ui">Fig. 04 — Typewriter</span></Row>
          <Row name="typewriter" spec="Special Elite · 16/27 · Working Order paper only"><span style={{ font: '400 20px/1.6 "Special Elite", monospace' }}>what do we want to finish today?</span></Row>
          <Row name="computer" spec="Departure Mono · 16/26 · upper · screen and receipts"><span style={{ font: '400 20px/1.6 "Departure Mono", monospace' }}>&gt; SHIP MOSAIC_</span></Row>
        </Section>

        <Section n="04" kicker="Radius 0 · fast 150ms · base 180ms · ease (.2,.8,.2,1)" title="Motion">
          <Row name="hover" spec="150ms colour"><Button>Hover me</Button><Chip pressed={false} onClick={() => {}}>Hover</Chip></Row>
          <Row name="reduced motion" spec="prefers-reduced-motion: no transitions, no animations"><span className="text-xs text-muted">Every tool respects it; sounds and trips shorten to an instant.</span></Row>
        </Section>

        <Section n="05" kicker="One primary per screen" title="Buttons">
          <Row name="primary" spec="Signal fill · h36 · px24"><Button variant="primary">Download</Button><Button variant="primary" disabled>Download</Button></Row>
          <Row name="outline" spec="Default · border line · hover surface"><Button>Open</Button><Button>Save</Button><Button disabled>Disabled</Button></Row>
          <Row name="ghost" spec="Quiet · no border"><Button variant="ghost">Reset</Button><Button variant="ghost" disabled>Reset</Button></Row>
          <Row name="icon" spec="36×36 square · outline"><Button icon aria-label="Undo"><IconUndo /></Button><Button icon aria-label="Redo"><IconRedo /></Button><Button icon aria-label="Copy"><IconCopy /></Button><Button icon aria-label="Copied"><IconCheck /></Button><Button icon disabled aria-label="Undo"><IconUndo /></Button></Row>
          <Row name="choice" spec="Mono · under a printed sheet"><button className="p-back">File to calendar · {cmd}{plus}S</button><button className="p-back">Discard to bin · {cmd}{plus}⌫</button></Row>
          <Row name="square icon" spec="44×44 · header"><button className="p-tray" aria-label="Sound">{WO_ICONS[3][1]}</button></Row>
          <Row name="fab" spec="44 round · bottom right · shortcuts"><button className="p-fab" aria-label="Shortcuts">{WO_ICONS[7][1]}</button></Row>
        </Section>

        <Section n="06" kicker="Selected = inverted, never Signal" title="Chips">
          <Row name="chip" spec="h28 · mono · pressed / idle"><Chip pressed onClick={() => {}}>Pressed</Chip><Chip pressed={false} onClick={() => {}}>Idle</Chip></Row>
          <Row name="chip group" spec="Label above · single select">
            <ChipGroup label="Fit" value={chip} onChange={setChip} options={[{ value: "fit", label: "Fit" }, { value: "fill", label: "Fill" }, { value: "tile", label: "Tile" }]} />
          </Row>
          <Row name="with ratio icon" spec="RatioIcon · dashed = free">
            <ChipGroup label="Frame" value={ratio} onChange={setRatio} options={[["free", null], ["1:1", 1], ["4:3", 4 / 3], ["3:4", 3 / 4], ["16:9", 16 / 9]].map(([v, r]) => ({ value: v as string, label: v as string, icon: <RatioIcon ratio={r as number | null} /> }))} />
          </Row>
          <Row name="with swatch" spec="Swatch · none = diagonal">
            <ChipGroup label="Colour" value={color} onChange={setColor} options={[{ value: "none", label: "None", icon: <Swatch none /> }, { value: "signal", label: "Signal", icon: <Swatch color="#E8480C" /> }, { value: "ink", label: "Ink", icon: <Swatch color="#111210" /> }, { value: "paper", label: "Paper", icon: <Swatch color="#F1EFE9" /> }]} />
          </Row>
          <Row name="segmented tabs" spec="Icons only · current = inverted">
            <div className="p-seg" role="tablist">{[0, 1, 2].map(i => <button key={i} className="p-tray" aria-current={room === i} onClick={() => setRoom(i)} aria-label={["Calendar", "Machine", "Bin"][i]}>{WO_ICONS[i][1]}</button>)}</div>
          </Row>
        </Section>

        <Section n="07" kicker="The label states the on state" title="Switches">
          <Row name="switch" spec="32×18 · on = Signal"><Switch checked={sw} onChange={setSw} label="On" /><Switch checked={sw2} onChange={setSw2} label="Off" /></Row>
          <Row name="switch row" spec="Label left · switch right · min h36"><div className="w-full max-w-[340px]"><SwitchRow label="Show frame" checked={frame} onChange={setFrame} /></div></Row>
          <Row name="mode switch" spec="Tactile · icon on the knob · no text"><button className="p-sw" role="switch" aria-checked={machine} aria-label="Machine" onClick={() => setMachine(m => !m)}>
            <span className="ghost" style={{ [machine ? "left" : "right"]: 14 }}>{machine ? WO_ICONS[5][1] : WO_ICONS[6][1]}</span><span className="knob">{machine ? WO_ICONS[6][1] : WO_ICONS[5][1]}</span></button></Row>
          <Row name="finish" spec="18 round · pressed = ring">{[["orange", "#E2642A"], ["blue", "#8FB0CC"]].map(([f, c]) => <button key={f} className="p-fin" style={{ ["--c" as string]: c }} aria-pressed={finish === f} aria-label={f} onClick={() => setFinish(f)} />)}</Row>
        </Section>

        <Section n="08" kicker="Two layouts only: label above, or label left" title="Inputs">
          <Row name="select" spec="h36 · mono · canvas fill"><Select aria-label="Format" defaultValue="PNG" className="w-[88px]"><option>PNG</option><option>JPEG</option><option>SVG</option></Select></Row>
          <Row name="group" spec="Label above"><Group label="Download format" className="mt-0"><Select aria-label="Format" defaultValue="PNG" className="w-[120px]"><option>PNG</option><option>JPEG</option></Select></Group></Row>
          <Row name="keycaps" spec="Mono 11 · 2px bottom"><span className="p-kbd">{cmd}</span><span className="p-kbd">S</span><span className="p-kbd">Esc</span><span className="p-kbd">←</span><span className="p-kbd">→</span><span className="p-kbd">/print</span></Row>
        </Section>

        <Section n="09" kicker="Index · title · helper · seam · controls" title="Cards">
          <div className="grid gap-6 md:grid-cols-2">
            <Card index="01" title="Image" helper={["Drop a picture, or use the camera.", "Nothing leaves this browser."]}>
              <div className="flex gap-2"><Button>Choose image</Button><Button>Camera</Button></div>
              <Note>JPEG · PNG · WEBP</Note>
            </Card>
            <Card index="02" title="Size" helper={["Studs across the long side."]}>
              <ChipGroup label="Studs" value={chip} onChange={setChip} options={[{ value: "fit", label: "48" }, { value: "fill", label: "64" }, { value: "tile", label: "96" }]} />
              <Note error>That image is too small for 96 studs</Note>
            </Card>
          </div>
          <Row name="note" spec="Label · error = ■ Signal mark"><Note>Saved to this browser</Note><Note error>Couldn't read that file</Note></Row>
        </Section>

        <Section n="10" kicker="14px kit set · 16px tool set · stroke, currentColor" title="Icons">
          <div className="grid grid-cols-3 border-l border-t border-line sm:grid-cols-5 lg:grid-cols-6">
            {([["undo", <IconUndo />], ["redo", <IconRedo />], ["copy", <IconCopy />], ["check", <IconCheck />], ["theme", <IconTheme />],
              ["ratio 1:1", <RatioIcon ratio={1} />], ["ratio 16:9", <RatioIcon ratio={16 / 9} />], ["ratio free", <RatioIcon ratio={null} />], ["swatch", <Swatch color="#E8480C" />], ["swatch none", <Swatch none />],
              ...WO_ICONS] as [string, ReactNode][]).map(([n, ic]) => (
              <div key={n} className="flex h-24 flex-col items-center justify-center gap-3 border-b border-r border-line bg-background"><span className="text-foreground">{ic}</span><Caption>{n}</Caption></div>
            ))}
          </div>
        </Section>

        <Section n="11" kicker="Rulers · crosshairs · dot grid · figure caption" title="Canvas">
          <div className="relative h-[320px] overflow-hidden border border-line bg-canvas dot-grid">
            <Ruler orientation="x" /><Ruler orientation="y" />
            <div className="absolute inset-[64px_72px_48px_88px]"><Crosshairs /><div className="grid h-full place-items-center"><span className="label">Output sits here</span></div></div>
            <span className="label absolute bottom-3 left-10">Fig. 01 — Mosaic</span>
          </div>
        </Section>

        <Section n="12" kicker="Lifted from the tools" title="Patterns">
          <Row name="header" spec="Wordmark · kicker · segmented tabs · tools right">
            <div className="flex w-full flex-wrap items-center gap-3 border border-line p-3"><span className="p-chip">Working Order</span><span className="label">Tool 04</span><span className="flex-1" />
              <div className="p-seg">{[0, 1, 2].map(i => <button key={i} className="p-tray" aria-current={i === 1} aria-label={WO_ICONS[i][0]}>{WO_ICONS[i][1]}</button>)}</div><span className="flex-1" />
              <button className="p-tray" aria-label="Sound">{WO_ICONS[3][1]}</button></div>
          </Row>
          <Row name="shortcuts card" spec="FAB → card · grouped · Esc closes">
            <div className="w-full max-w-[340px] border border-line bg-background p-4" style={{ boxShadow: "0 30px 60px -30px rgba(0,0,0,.5)" }}>
              <p className="label">When a sheet is out</p>
              <dl className="mt-2 grid grid-cols-[96px_1fr] items-center gap-x-3 gap-y-2 text-[13px]">
                <dt className="flex justify-end gap-1"><span className="p-kbd">{cmd}</span><span className="p-kbd">S</span></dt><dd>File it to the calendar</dd>
                <dt className="flex justify-end gap-1"><span className="p-kbd">{cmd}</span><span className="p-kbd">⌫</span></dt><dd>Discard it to the bin</dd>
                <dt className="flex justify-end gap-1"><span className="p-kbd">{cmd}</span><span className="p-kbd">E</span></dt><dd>Write back on it</dd>
              </dl>
            </div>
          </Row>
        </Section>

        <Section n="13" kicker="Objects keep their own materials; the page stays D52" title="Machines">
          <Row name="typewriter keys" spec="Sculpted ivory · Signal for the one action">
            <div className="p-well"><span className="p-key">Q</span><span className="p-key">W</span><span className="p-key">E</span><span className="p-key wide">return</span><span className="p-key act">PULL</span></div>
          </Row>
          <Row name="computer keys" spec="Graphite · mono"><span className="p-ckey">A</span><span className="p-ckey">S</span><span className="p-ckey">D</span><span className="p-ckey" style={{ width: 76, background: "linear-gradient(#F07A55,#D94E34)", color: "#111210", fontSize: 10, letterSpacing: ".12em" }}>PRINT</span></Row>
          <Row name="screen" spec="Departure Mono · scanlines"><div className="p-crt"><div className="dim">WORKING ORDER · TUE 1 DEC · 02 QUEUED</div><br /><div>01 [ ] SHIP MOSAIC</div><div>02 [X] REPLY TO RECRUITER</div><div>&gt; _</div></div></Row>
        </Section>

        <Section n="14" kicker="One sheet, two forms" title="Paper">
          <div className="grid items-start gap-10 lg:grid-cols-2">
            <div><div className="p-page"><div className="head"><span>working order · wo-1201-01</span><span>tue 1 dec</span></div><div><b>01</b><span className="p-done">ship mosaic</span></div><div><b>02</b>reply to recruiter</div><div><b>03</b>buy oat milk</div></div><div className="mt-4"><Caption>Typed page · typewriter</Caption></div></div>
            <div><div className="p-rcpt"><div>WORKING ORDER · WO-1201-01</div><div className="dim">TUE 1 DEC 2026 · 09:14</div><div className="dim">{"-".repeat(30)}</div><div><b>01</b><span className="p-done">SHIP MOSAIC</span></div><div><b>02</b>REPLY TO RECRUITER</div><div className="dim">{"-".repeat(30)}</div><div>ITEMS 02 · DONE 01</div></div><div className="mt-4"><Caption>Dot-matrix receipt · computer</Caption></div></div>
          </div>
          <Row name="crumpled sheet" spec="A binned sheet, in the bin room"><span className="p-ball" /><span className="p-ball" style={{ ["--a" as string]: "140deg" }} /></Row>
        </Section>

        <Section n="15" kicker="Every component above, in use" title="Tools">
          <div className="grid gap-6 md:grid-cols-2">
            {[["mosaic/", "01 · Mosaic"], ["bricks/", "02 · Bricks"], ["memo/", "03 · Pookie Memo"], ["order/", "04 · Working Order"]].map(([href, name]) => (
              <a key={href} href={`../${href}`} className="group block border border-line bg-background">
                <div className="relative h-[260px] overflow-hidden"><iframe src={`../${href}`} title={name} loading="lazy" tabIndex={-1} className="pointer-events-none absolute left-0 top-0 h-[1040px] w-[1600px] origin-top-left scale-[.4] border-0" /></div>
                <div className="flex items-center justify-between border-t border-line px-4 py-3"><span className="mono-ui">{name}</span><span className="label group-hover:text-foreground">Open →</span></div>
              </a>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
