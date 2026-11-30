import { useEffect, useRef } from "react";

/** Tick ruler along a canvas edge: minor tick every 8px, labels every 80px (the D52 "cutting mat" detail). */
export function Ruler({ orientation }: { orientation: "x" | "y" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const draw = () => {
      const r = c.getBoundingClientRect(), dpr = 2, x = c.getContext("2d")!;
      c.width = r.width * dpr; c.height = r.height * dpr; x.scale(dpr, dpr);
      const cs = getComputedStyle(c);
      x.strokeStyle = cs.getPropertyValue("--tick"); x.fillStyle = cs.getPropertyValue("--muted");
      x.font = "500 9px JetBrains Mono"; x.lineWidth = 1;
      const len = orientation === "x" ? r.width : r.height;
      for (let i = 0; i < len; i += 8) {
        const big = i % 80 === 0, L = big ? 12 : i % 40 === 0 ? 8 : 4;
        x.beginPath();
        if (orientation === "x") { x.moveTo(i + .5, 24); x.lineTo(i + .5, 24 - L); } else { x.moveTo(24, i + .5); x.lineTo(24 - L, i + .5); }
        x.stroke();
        if (big && i > 0) {
          if (orientation === "x") x.fillText(String(i / 8), i + 3, 10);
          else { x.save(); x.translate(9, i + 3); x.rotate(-Math.PI / 2); x.fillText(String(i / 8), 0, 0); x.restore(); }
        }
      }
    };
    const ro = new ResizeObserver(draw); ro.observe(c);
    const mo = new MutationObserver(draw); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.fonts?.ready.then(draw);
    return () => { ro.disconnect(); mo.disconnect(); };
  }, [orientation]);
  return <canvas ref={ref} aria-hidden className={orientation === "x"
    ? "pointer-events-none absolute left-6 top-0 h-6 w-[calc(100%-24px)] border-b border-line bg-canvas"
    : "pointer-events-none absolute left-0 top-6 h-[calc(100%-24px)] w-6 border-r border-line bg-canvas"} />;
}

/** Crosshair marks at the four corners of the output. */
export function Crosshairs() {
  const c = "pointer-events-none absolute h-3.5 w-3.5 text-tick before:absolute before:left-1.5 before:top-0 before:h-3.5 before:w-px before:bg-current after:absolute after:left-0 after:top-1.5 after:h-px after:w-3.5 after:bg-current";
  return <><span className={`${c} left-1 top-1`} /><span className={`${c} right-1 top-1`} /><span className={`${c} bottom-1 left-1`} /><span className={`${c} bottom-1 right-1`} /></>;
}
