import { prettyDate, clockTime, shortDate } from "../lib/dates";
import { ReceiptLine } from "./ReceiptLine";

const TEETH = 40;
const buildTear = () => {
  const top = [];
  const bottom = [];
  for (let i = 0; i <= TEETH; i += 1) {
    const x = `${((i / TEETH) * 100).toFixed(2)}%`;
    top.push(`${x} ${i % 2 === 0 ? "7px" : "0px"}`);
  }
  for (let i = TEETH; i >= 0; i -= 1) {
    const x = `${((i / TEETH) * 100).toFixed(2)}%`;
    bottom.push(`${x} ${i % 2 === 0 ? "calc(100% - 7px)" : "100%"}`);
  }
  return `polygon(${top.join(", ")}, ${bottom.join(", ")})`;
};
const TEAR = buildTear();

export const ReceiptPaper = ({
  dateKey,
  items,
  mode,
  reducedMotion,
  onToggle,
  onEdit,
  onRemove,
  readOnly = false,
  compact = false,
  revealFrom = null,
  stagger = 220,
  nowTs,
}) => {
  const done = items.filter((i) => i.done).length;
  const total = items.length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <div
      data-testid="receipt-paper-container"
      className="wo-object relative w-full px-5 pb-6 pt-5"
      style={{
        background: "var(--paper)",
        color: "var(--ink)",
        clipPath: TEAR,
        backgroundImage:
          "repeating-linear-gradient(0deg, rgba(0,0,0,0.022) 0px, rgba(0,0,0,0.022) 1px, transparent 1px, transparent 3px)",
      }}
    >
      <header className="relative text-center">
        <h1 className="font-sans text-[13px] font-extrabold uppercase tracking-[0.3em]">working order</h1>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--faded)" }}>
          {compact ? shortDate(dateKey) : prettyDate(dateKey)} · {clockTime()}
        </p>
        <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.3em]" style={{ color: "var(--faded)" }}>
          order for the day
        </p>
        <div className="my-3 border-t border-dashed" style={{ borderColor: "var(--rule)" }} />
      </header>

      <div className="relative">
        {items.map((item, i) =>
          readOnly ? (
            <div key={item.id} className="flex items-start gap-2 py-[2px]">
              <span className="pt-[6px] font-mono text-[10px]" style={{ color: "var(--faded)" }}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <span
                className={`flex-1 break-words ${
                  mode === "cli" ? "font-mono text-[13px]" : "font-serif text-[17px] leading-tight"
                } ${item.done ? "line-through decoration-2" : ""}`}
                style={{
                  color: item.done ? "var(--faded)" : "var(--ink)",
                  textDecorationColor: "var(--pen)",
                }}
              >
                {item.text}
              </span>
            </div>
          ) : (
            <ReceiptLine
              key={item.id}
              item={item}
              index={i}
              mode={mode}
              reducedMotion={reducedMotion}
              nowTs={nowTs}
              revealDelay={revealFrom != null && i >= revealFrom ? (i - revealFrom) * stagger : null}
              onToggle={onToggle}
              onEdit={onEdit}
              onRemove={onRemove}
            />
          ),
        )}
      </div>

      <div className="mt-3 border-t border-dashed pt-3" style={{ borderColor: "var(--rule)" }}>
        <div
          className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]"
          style={{ color: "var(--faded)" }}
        >
          <span data-testid="receipt-total">items {String(total).padStart(2, "0")}</span>
          <span data-testid="receipt-done">crossed {String(done).padStart(2, "0")}</span>
        </div>
        <div className="mt-2 h-[6px] w-full" style={{ background: "var(--paper-edge)" }}>
          <div
            className="h-full"
            style={{
              width: `${pct}%`,
              background: "var(--ink)",
              transition: "width 400ms cubic-bezier(0.22,1,0.36,1)",
            }}
            data-testid="receipt-progress"
          />
        </div>
        <p
          className="mt-3 text-center font-mono text-[9px] uppercase tracking-[0.3em]"
          style={{ color: "var(--faded)" }}
        >
          {pct === 100 && total > 0 ? "all served · thank you" : "no refunds on unfinished days"}
        </p>
        <div className="mt-3 flex h-7 items-end justify-center gap-[2px]" aria-hidden="true">
          {Array.from({ length: 34 }).map((_, i) => (
            <span
              key={i}
              style={{ width: i % 3 === 0 ? 3 : 1.5, height: 14 + ((i * 7) % 12), background: "var(--ink)" }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
