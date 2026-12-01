import { useRef, useState } from "react";
import { sound } from "../lib/sound";

const STRIKE_THRESHOLD = 0.45;

export const ReceiptLine = ({
  item,
  index,
  mode,
  reducedMotion,
  revealDelay,
  nowTs,
  onToggle,
  onEdit,
  onRemove,
}) => {
  const rowRef = useRef(null);
  const dragRef = useRef(null);
  const [drag, setDrag] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.text);

  const font = mode === "cli" ? "font-mono text-[15px]" : "font-serif text-[21px] leading-[1.2]";

  const start = (e) => {
    if (editing || !rowRef.current) return;
    const rect = rowRef.current.getBoundingClientRect();
    dragRef.current = { x0: e.clientX, y0: e.clientY, rect, moved: 0, played: false };
    setDrag({ from: e.clientX - rect.left, to: e.clientX - rect.left });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
  };

  const move = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.x0;
    d.moved = Math.max(d.moved, Math.abs(dx));
    if (d.moved > 8 && !d.played) {
      d.played = true;
      sound.pen();
    }
    setDrag({ from: d.x0 - d.rect.left, to: e.clientX - d.rect.left });
  };

  const end = () => {
    const d = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!d) return;
    const ratio = d.moved / d.rect.width;
    if (d.moved < 6) {
      setDraft(item.text);
      setEditing(true);
      return;
    }
    if (ratio >= STRIKE_THRESHOLD) {
      if (item.done) sound.undo();
      else sound.penDone();
      onToggle(item.id);
    }
  };

  const commit = () => {
    setEditing(false);
    if (draft.trim() !== item.text) onEdit(item.id, draft);
  };

  const strokeLeft = drag ? Math.min(drag.from, drag.to) : 0;
  const strokeWidth = drag ? Math.abs(drag.to - drag.from) : 0;

  // ink ages: the longer a line has been crossed, the more it smudges and fades
  const ageH = item.done && item.doneAt ? ((nowTs || Date.now()) - new Date(item.doneAt).getTime()) / 3.6e6 : 0;
  const age = Math.max(0, Math.min(ageH / 8, 1));

  if (editing) {
    return (
      <div className="relative flex items-start gap-2 py-[3px]" data-testid={`receipt-item-editing-${index}`}>
        <span className="pt-[6px] font-mono text-[11px]" style={{ color: "var(--faded)" }}>
          {String(index + 1).padStart(2, "0")}
        </span>
        <input
          autoFocus
          data-testid={`inline-edit-input-${index}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") setEditing(false);
          }}
          className={`w-full border-b border-dashed bg-transparent px-1 outline-none ${font}`}
          style={{ borderColor: "var(--rule)", color: "var(--ink)", background: "rgba(0,0,0,0.03)" }}
        />
        <button
          type="button"
          aria-label="delete line"
          data-testid={`delete-line-${index}`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onRemove(item.id)}
          className="mt-[5px] font-mono text-[10px] uppercase tracking-widest hover:underline"
          style={{ color: "var(--pen)" }}
        >
          del
        </button>
      </div>
    );
  }

  return (
    <div
      ref={rowRef}
      data-testid="receipt-item-line"
      data-line-index={index}
      data-done={item.done ? "true" : "false"}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      className="group relative select-none touch-none cursor-crosshair py-[3px] pr-1"
      title="drag across to cross off · tap to edit"
      style={
        revealDelay != null && !reducedMotion
          ? { animation: `printLine 420ms cubic-bezier(0.22,1,0.36,1) ${revealDelay}ms both` }
          : undefined
      }
    >
      <div className="flex items-start gap-2">
        <span className="pt-[7px] font-mono text-[11px]" style={{ color: "var(--faded)" }}>
          {String(index + 1).padStart(2, "0")}
        </span>
        <div className="relative flex-1">
          <span
            className={`inline break-words ${font}`}
            style={{
              color: item.done ? "var(--faded)" : "var(--ink)",
              opacity: item.done ? 1 - 0.3 * age : 1,
              transition: "color 200ms ease, opacity 600ms ease",
            }}
          >
            {item.text}
            {item.project ? (
              <em
                className="ml-2 font-mono text-[10px] not-italic uppercase tracking-widest"
                style={{ color: "var(--faded)" }}
              >
                #{item.project}
              </em>
            ) : null}
          </span>
          {item.done ? (
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              preserveAspectRatio="none"
              data-testid={`strike-${index}`}
              data-ink-age={age.toFixed(2)}
              style={{
                filter: `blur(${(age * 1.1).toFixed(2)}px)`,
                opacity: 1 - 0.35 * age,
                transition: "filter 800ms ease, opacity 800ms ease",
              }}
            >
              <line
                x1="0%"
                y1="59%"
                x2="100%"
                y2="47%"
                stroke="var(--pen)"
                strokeWidth={2.6 + age * 1.6}
                strokeLinecap="round"
                style={{ animation: reducedMotion ? "none" : "inkWipe 300ms ease-out" }}
              />
              <line
                x1="3%"
                y1="66%"
                x2="70%"
                y2="61%"
                stroke="var(--pen)"
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity={0.4 - 0.2 * age}
                style={{ animation: reducedMotion ? "none" : "inkWipe 420ms ease-out" }}
              />
              {age > 0.12 ? (
                <line
                  x1="8%"
                  y1="54%"
                  x2="94%"
                  y2="50%"
                  stroke="var(--pen)"
                  strokeWidth={5 + age * 5}
                  strokeLinecap="round"
                  opacity={0.1 * age}
                />
              ) : null}
            </svg>
          ) : null}
        </div>
      </div>

      {drag && strokeWidth > 4 ? (
        <div
          data-testid="pen-strike-canvas"
          className="pointer-events-none absolute top-1/2 h-[3px] rounded-full"
          style={{ left: strokeLeft, width: strokeWidth, opacity: 0.85, background: "var(--pen)" }}
        />
      ) : null}
    </div>
  );
};
