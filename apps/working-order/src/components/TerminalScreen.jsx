import { X } from "lucide-react";

export const TerminalScreen = ({
  mode,
  value,
  onChange,
  onKeyDown,
  queue,
  onRemoveQueued,
  notice,
  inputRef,
}) => {
  const cli = mode === "cli";

  const shell = cli
    ? {
        border: "3px solid #222D28",
        background: "#121815",
        boxShadow: "inset 0 3px 12px rgba(0,0,0,0.8)",
      }
    : {
        border: "1px solid #DCD5C2",
        background: "#F8F5EC",
        backgroundImage:
          "radial-gradient(circle at 1px 1px, rgba(43,92,184,0.22) 1px, transparent 1.4px)",
        backgroundSize: "14px 14px",
        boxShadow: "inset 0 2px 10px rgba(120,110,85,0.18)",
      };

  const dim = cli ? "#4E8E69" : "#696E7E"; // placeholder + hints, 4.6:1 on each screen
  const ink = cli ? "#4ADE80" : "#2B5CB8";
  const inkSoft = cli ? "#7CF0A6" : "#28518F";

  return (
    <div className="relative overflow-hidden rounded-[10px] px-3.5 py-3" style={shell} data-testid="terminal-screen">
      {cli ? (
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(0,0,0,0.35) 0px, rgba(0,0,0,0.35) 1px, transparent 1px, transparent 3px)",
          }}
        />
      ) : null}

      <div className="relative">
        <div
          className="mb-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.25em]"
          style={{ color: dim }}
        >
          <span>{cli ? "cli mode" : "script mode · notepad"}</span>
          <span data-testid="queue-count">queue {String(queue.length).padStart(2, "0")}</span>
        </div>

        <div className="min-h-[86px] max-h-[168px] space-y-[3px] overflow-y-auto pr-1" data-testid="queue-list">
          {queue.length === 0 ? (
            <p
              className={`pt-1 ${cli ? "font-mono text-[11px]" : "font-serif text-[17px]"}`}
              style={{ color: dim }}
            >
              {cli ? "// queue empty — type a task, hit enter" : "nothing queued yet…"}
            </p>
          ) : null}
          {queue.map((q, i) => (
            <div key={q.id} className="group flex items-center gap-2" data-testid={`queued-item-${i}`}>
              <span className="font-mono text-[11px]" style={{ color: dim }}>
                {cli ? "›" : String(i + 1).padStart(2, "0")}
              </span>
              <span
                className={`flex-1 truncate ${cli ? "font-mono text-[13px]" : "font-serif text-[18px] leading-tight"}`}
                style={{ color: ink }}
              >
                {q.text}
              </span>
              <button
                type="button"
                aria-label="remove queued task"
                data-testid={`queued-remove-${i}`}
                onClick={() => onRemoveQueued(q.id)}
                className="opacity-70 hover:opacity-100"
                style={{ color: dim, transition: "opacity 150ms ease" }}
              >
                <X size={11} />
              </button>
            </div>
          ))}
        </div>

        <div
          className="mt-2 flex items-baseline gap-2 border-t pt-2"
          style={{ borderColor: cli ? "rgba(47,122,78,0.35)" : "rgba(43,92,184,0.22)" }}
        >
          <span className="font-mono text-[13px]" style={{ color: ink }}>
            {cli ? "$" : "✎"}
          </span>
          <input
            ref={inputRef}
            data-testid="task-input-field"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            spellCheck="false"
            autoComplete="off"
            placeholder={cli ? "type a task or /help" : "what's on today?"}
            className={`w-full flex-1 bg-transparent outline-none ${
              cli ? "font-mono text-[14px]" : "font-serif text-[19px] leading-tight"
            }`}
            style={{ color: inkSoft, caretColor: ink }}
          />
          {!value ? (
            <span className="blink font-mono text-[14px]" style={{ color: ink }}>
              ▋
            </span>
          ) : null}
        </div>

        <p
          className="mt-2 h-[12px] truncate font-mono text-[9px] uppercase tracking-[0.18em]"
          style={{ color: dim }}
          data-testid="terminal-notice"
        >
          {notice}
        </p>
      </div>

      <style>{`
        [data-testid="task-input-field"]::placeholder { color: ${dim}; opacity: 1; }
      `}</style>
    </div>
  );
};
