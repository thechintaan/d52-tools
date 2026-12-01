import { X, Printer, CalendarArrowUp, Trash2 } from "lucide-react";
import { shortDate } from "../lib/dates";
import { sound } from "../lib/sound";

export const BacklogDrawer = ({ open, onClose, backlog, onPrint, onRemove }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" data-testid="backlog-drawer">
      <button
        type="button"
        aria-label="close backlog"
        onClick={onClose}
        className="absolute inset-0 bg-black/55"
        data-testid="backlog-backdrop"
      />
      <div
        className="d52-ui relative w-full max-w-md p-5 pb-7"
        style={{
          background: "var(--case)",
          borderTop: "1px solid var(--stroke)",
          borderLeft: "1px solid var(--stroke)",
          borderRight: "1px solid var(--stroke)",
          animation: "slideUp 320ms cubic-bezier(0.22,1,0.36,1)",
        }}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full" style={{ background: "var(--stroke)" }} />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: "var(--label)" }}>
            backlog · {backlog.length}
          </h2>
          <button type="button" onClick={onClose} data-testid="backlog-close" aria-label="close">
            <X size={16} style={{ color: "var(--label)" }} />
          </button>
        </div>

        {backlog.length === 0 ? (
          <p className="py-8 text-center font-mono text-[11px] uppercase tracking-widest text-[color:var(--d52-muted)]">
            nothing owed. clean slate.
          </p>
        ) : (
          <ul className="max-h-[46vh] space-y-1 overflow-y-auto pr-1">
            {backlog.map((b, i) => (
              <li
                key={b.id}
                data-testid={`backlog-item-${i}`}
                className="flex items-center gap-3 border-b border-dashed px-3 py-2"
                style={{ background: "var(--paper)", borderColor: "var(--rule)" }}
              >
                <span className="font-mono text-[9px] uppercase tracking-widest" style={{ color: "var(--faded)" }}>
                  {shortDate(b.fromDate)}
                </span>
                <span className="flex-1 font-serif text-[17px] leading-tight" style={{ color: "var(--ink)" }}>
                  {b.text}
                </span>
                <button
                  type="button"
                  aria-label="reprint item"
                  data-testid={`backlog-reprint-${i}`}
                  onClick={() => {
                    sound.print(1);
                    onPrint([b]);
                  }}
                  className="text-[color:var(--d52-fg)] hover:text-[color:var(--d52-accent)]"
                  style={{ transition: "color 150ms ease" }}
                >
                  <Printer size={15} />
                </button>
                <button
                  type="button"
                  aria-label="drop item"
                  data-testid={`backlog-drop-${i}`}
                  onClick={() => onRemove([b.id])}
                  className="text-[color:var(--d52-muted)] hover:text-[color:var(--d52-fg)]"
                  style={{ transition: "color 150ms ease" }}
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}

        {backlog.length > 0 ? (
          <button
            type="button"
            data-testid="backlog-print-all"
            onClick={() => {
              sound.print(backlog.length);
              onPrint(backlog);
            }}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-md py-3 font-mono text-[11px] font-bold uppercase tracking-[0.25em]"
            style={{
              background: "var(--accent)",
              color: "var(--accent-ink)",
              transition: "background-color 150ms ease, transform 120ms ease",
            }}
          >
            <CalendarArrowUp size={14} /> print all onto today
          </button>
        ) : null}
      </div>
    </div>
  );
};
