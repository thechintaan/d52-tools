import { X } from "lucide-react";
import { THEMES, PAPERS } from "../lib/themes";

const REPRINTS = [
  { id: "full", label: "full copy", hint: "everything again, crossed lines included" },
  { id: "unfinished", label: "unfinished only", hint: "crossed lines stay in the archive" },
  { id: "new", label: "new lines only", hint: "each sheet stands alone" },
];

const Row = ({ title, children }) => (
  <div className="mb-5">
    <p className="mb-2 font-sans text-[9px] font-extrabold uppercase tracking-[0.24em]" style={{ color: "var(--faded)" }}>
      {title}
    </p>
    {children}
  </div>
);

export const SettingsPanel = ({ open, onClose, settings, onChange }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/70 px-6" data-testid="settings-panel">
      <div className="w-full max-w-sm p-5" style={{ background: "var(--paper)", color: "var(--ink)" }}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-sans text-[11px] font-extrabold uppercase tracking-[0.28em]">settings</h2>
          <button type="button" onClick={onClose} data-testid="settings-close" aria-label="close settings">
            <X size={16} style={{ color: "var(--faded)" }} />
          </button>
        </div>

        <Row title="what prints on a fresh copy">
          <div className="space-y-1">
            {REPRINTS.map((r) => {
              const on = settings.reprintMode === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  data-testid={`reprint-option-${r.id}`}
                  onClick={() => onChange({ reprintMode: r.id })}
                  className="flex w-full items-start gap-2 px-2 py-2 text-left"
                  style={{
                    border: `1px solid ${on ? "var(--pen)" : "var(--rule)"}`,
                    background: on ? "rgba(0,0,0,0.04)" : "transparent",
                    transition: "border-color 150ms ease, background-color 150ms ease",
                  }}
                >
                  <span
                    className="mt-[3px] h-[9px] w-[9px] rounded-full"
                    style={{ background: on ? "var(--pen)" : "transparent", border: "1px solid var(--faded)" }}
                  />
                  <span>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.16em]">{r.label}</span>
                    <span className="block font-serif text-[15px] leading-tight" style={{ color: "var(--faded)" }}>
                      {r.hint}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </Row>

        <Row title="paper stock">
          <div className="flex gap-2">
            {PAPERS.map((p) => {
              const on = settings.paper === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`paper-option-${p.id}`}
                  onClick={() => onChange({ paper: p.id })}
                  className="flex flex-1 items-center gap-2 px-2 py-2 font-mono text-[10px] uppercase tracking-[0.16em]"
                  style={{
                    border: `1px solid ${on ? "var(--pen)" : "var(--rule)"}`,
                    transition: "border-color 150ms ease",
                  }}
                >
                  <span
                    className="h-[14px] w-[14px] rounded-full"
                    style={{ background: p.swatch, boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.25)" }}
                  />
                  {p.name}
                </button>
              );
            })}
          </div>
        </Row>

        <Row title="casing finish">
          <div className="flex gap-2">
            {THEMES.map((t) => {
              const on = settings.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`theme-swatch-${t.id}`}
                  onClick={() => onChange({ theme: t.id })}
                  className="flex flex-1 items-center gap-2 px-2 py-2 font-mono text-[10px] uppercase tracking-[0.16em]"
                  style={{
                    border: `1px solid ${on ? "var(--pen)" : "var(--rule)"}`,
                    transition: "border-color 150ms ease",
                  }}
                >
                  <span
                    className="h-[14px] w-[14px] rounded-full"
                    style={{
                      background: `linear-gradient(135deg, ${t.swatch[0]} 0 50%, ${t.swatch[1]} 50% 100%)`,
                      boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.25)",
                    }}
                  />
                  {t.name}
                </button>
              );
            })}
          </div>
        </Row>

        <button
          type="button"
          data-testid="settings-done"
          onClick={onClose}
          className="mt-1 w-full py-2 font-mono text-[10px] uppercase tracking-[0.25em]"
          style={{ border: "1px solid var(--rule)" }}
        >
          done
        </button>
      </div>
    </div>
  );
};
