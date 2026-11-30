// Small stroke icons, 14px, currentColor.
const s = { width: 14, height: 14, viewBox: "0 0 14 14", fill: "none", stroke: "currentColor" } as const;
export const IconUndo = () => <svg {...s}><path d="M4 3 1.5 5.5 4 8" /><path d="M1.5 5.5h7a3.5 3.5 0 0 1 0 7H6" /></svg>;
export const IconRedo = () => <svg {...s}><path d="M10 3l2.5 2.5L10 8" /><path d="M12.5 5.5h-7a3.5 3.5 0 0 0 0 7H8" /></svg>;
export const IconCopy = () => <svg {...s}><rect x="4" y="4" width="8.5" height="8.5" /><path d="M10 4V1.5H1.5V10H4" /></svg>;
export const IconCheck = () => <svg {...s}><path d="M2 7.5 5.5 11 12 3.5" /></svg>;
export const IconTheme = () => <svg {...s}><circle cx="7" cy="7" r="5.5" /><path d="M7 1.5a5.5 5.5 0 0 1 0 11z" fill="currentColor" /></svg>;
export const RatioIcon = ({ ratio }: { ratio: number | null }) => {
  const r = ratio ?? 4 / 3, w = r >= 1 ? 14 : Math.round(14 * r), h = r >= 1 ? Math.round(14 / r) : 14;
  return <span className="inline-block flex-none border border-current" style={{ width: w, height: h, borderStyle: ratio ? "solid" : "dashed" }} />;
};
export const Swatch = ({ color, none }: { color?: string; none?: boolean }) =>
  <span className="inline-block h-3 w-3 flex-none border border-line" style={none ? { background: "linear-gradient(135deg,transparent 45%,var(--muted) 45% 55%,transparent 55%)" } : { background: color }} />;
