import { useEffect, useRef } from "react";

/* The D52 canvas chrome, as in every D52 tool (kit Ruler / Crosshairs / caption):
   tick rulers on the top and left edges, a corner box, crosshairs around the work, a "Fig." caption and a readout.
   Colours come from the D52 tokens (--d52-*), so it follows Paper / Ink. */

function Ruler({ orientation }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    const draw = () => {
      const r = c.getBoundingClientRect(), dpr = 2, x = c.getContext("2d");
      c.width = r.width * dpr; c.height = r.height * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cs = getComputedStyle(c);
      x.strokeStyle = cs.getPropertyValue("--d52-tick"); x.fillStyle = cs.getPropertyValue("--d52-muted");
      x.font = '500 9px "JetBrains Mono"'; x.lineWidth = 1;
      const len = orientation === "x" ? r.width : r.height;
      for (let i = 0; i < len; i += 8) {
        const big = i % 80 === 0, L = big ? 12 : i % 40 === 0 ? 8 : 4;
        x.beginPath();
        if (orientation === "x") { x.moveTo(i + 0.5, 24); x.lineTo(i + 0.5, 24 - L); } else { x.moveTo(24, i + 0.5); x.lineTo(24 - L, i + 0.5); }
        x.stroke();
        if (big && i > 0) {
          if (orientation === "x") x.fillText(String(i / 8), i + 3, 10);
          else { x.save(); x.translate(9, i + 3); x.rotate(-Math.PI / 2); x.fillText(String(i / 8), 0, 0); x.restore(); }
        }
      }
    };
    const ro = new ResizeObserver(draw); ro.observe(c);
    const mo = new MutationObserver(draw); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = matchMedia("(prefers-color-scheme: dark)"); mq.addEventListener("change", draw);
    document.fonts?.ready.then(draw);
    return () => { ro.disconnect(); mo.disconnect(); mq.removeEventListener("change", draw); };
  }, [orientation]);
  const base = { position: "fixed", pointerEvents: "none", zIndex: 45, background: "var(--d52-canvas)" };
  return (
    <canvas ref={ref} aria-hidden="true" data-testid={`ruler-${orientation}`}
      style={orientation === "x"
        ? { ...base, left: 24, top: 0, width: "calc(100% - 24px)", height: 24, borderBottom: "1px solid var(--d52-line)" }
        : { ...base, left: 0, top: 24, width: 24, height: "calc(100% - 24px)", borderRight: "1px solid var(--d52-line)" }} />
  );
}

export function Crosshairs() {
  const i = "var(--wo-cross-inset)"; // -20px, closer in on phones (index.css)
  const mark = (pos) => <span aria-hidden="true" className="wo-cross" style={{ position: "absolute", ...pos }} />;
  return (<>{mark({ left: i, top: i })}{mark({ right: i, top: i })}{mark({ left: i, bottom: i })}{mark({ right: i, bottom: i })}</>);
}

const label = { fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 500, letterSpacing: "var(--tracking-label)", textTransform: "uppercase", color: "var(--d52-muted)" };

export function Chrome({ caption, readout }) {
  return (
    <>
      <div aria-hidden="true" style={{ position: "fixed", left: 0, top: 0, width: 24, height: 24, zIndex: 46, background: "var(--d52-canvas)", borderRight: "1px solid var(--d52-line)", borderBottom: "1px solid var(--d52-line)" }} />
      <Ruler orientation="x" />
      <Ruler orientation="y" />
      <div className="hidden md:block" data-testid="fig-caption" style={{ ...label, position: "fixed", left: 40, bottom: 16, zIndex: 20 }}>{caption}</div>
      <div className="hidden md:block" data-testid="readout" style={{ ...label, position: "fixed", right: 24, top: 88, zIndex: 20, textAlign: "right", lineHeight: 1.6 }}>
        {readout.map((l) => <div key={l}>{l}</div>)}
      </div>
    </>
  );
}
