import { useState } from "react";
import { X, Printer } from "lucide-react";
import { ReceiptPaper } from "./ReceiptPaper";
import { prettyDate, shortDate, clockTime } from "../lib/dates";
import { sound } from "../lib/sound";

const CRUMPLE_BG =
  "radial-gradient(circle at 20% 30%, rgba(255,255,255,0.55) 0 12%, transparent 40%), radial-gradient(circle at 70% 65%, rgba(0,0,0,0.07) 0 18%, transparent 45%), repeating-linear-gradient(58deg, rgba(0,0,0,0.05) 0 2px, transparent 2px 7px), repeating-linear-gradient(-33deg, rgba(0,0,0,0.045) 0 1px, transparent 1px 6px)";

export const ArchiveBox = ({ archive, open, onOpen, onClose, onReprint, thump }) => {
  const [active, setActive] = useState(null);

  const grouped = archive.reduce((acc, r) => {
    (acc[r.date] = acc[r.date] || []).push(r);
    return acc;
  }, {});

  return (
    <>
      {/* the box itself, sitting on the desk */}
      <button
        type="button"
        data-testid="archive-box"
        aria-label={`archive box · ${archive.length} sheets`}
        onClick={() => {
          sound.drawer();
          onOpen();
        }}
        className="fixed bottom-5 right-5 z-30 w-[104px] text-left"
        style={{ animation: thump ? "boxThump 420ms ease-out" : undefined }}
      >
        <div className="relative">
          {/* back flaps */}
          <div
            className="mx-auto h-[16px] w-[86px] rounded-t-[3px]"
            style={{ background: "#A87C4C", boxShadow: "inset 0 2px 4px rgba(0,0,0,0.3)" }}
          />
          {/* body */}
          <div
            className="relative h-[58px] w-[104px] rounded-[3px]"
            style={{
              background: "linear-gradient(180deg, #C89A63 0%, #B4854E 100%)",
              boxShadow: "0 12px 20px -10px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.25)",
            }}
          >
            <span
              className="absolute left-0 right-0 top-[12px] h-[9px]"
              style={{ background: "rgba(240,232,214,0.55)" }}
            />
            <span
              className="absolute inset-x-3 bottom-2 block border px-1 py-[3px] text-center font-sans text-[8px] font-extrabold uppercase tracking-[0.18em]"
              style={{ borderColor: "rgba(0,0,0,0.28)", color: "#3A2A18" }}
            >
              archive · {archive.length}
            </span>
          </div>
        </div>
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center" data-testid="archive-drawer">
          <button
            type="button"
            aria-label="close archive"
            onClick={onClose}
            className="absolute inset-0 bg-black/60"
            data-testid="archive-backdrop"
          />
          <div
            className="relative w-full max-w-md rounded-t-2xl p-5 pb-7"
            style={{
              background: "#C89A63",
              borderTop: "1px solid #9C7546",
              animation: "slideUp 320ms cubic-bezier(0.22,1,0.36,1)",
            }}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#8F6C3C]" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-sans text-[11px] font-extrabold uppercase tracking-[0.28em] text-[#2A211A]">
                archive · {archive.length} sheet{archive.length === 1 ? "" : "s"}
              </h2>
              <button type="button" onClick={onClose} data-testid="archive-close" aria-label="close">
                <X size={16} className="text-[#2A211A]" />
              </button>
            </div>

            {archive.length === 0 ? (
              <p className="py-10 text-center font-mono text-[11px] uppercase tracking-widest text-[#5C4B32]">
                empty box. print something first.
              </p>
            ) : (
              <div className="max-h-[52vh] space-y-4 overflow-y-auto pr-1">
                {Object.keys(grouped)
                  .sort((a, b) => (a < b ? 1 : -1))
                  .map((date) => (
                    <div key={date}>
                      <p className="mb-1 font-sans text-[9px] font-extrabold uppercase tracking-[0.2em] text-[#3A2A18]">
                        {prettyDate(date)}
                      </p>
                      <ul className="space-y-[6px]">
                        {grouped[date].map((r, i) => {
                          const done = r.items.filter((x) => x.done).length;
                          return (
                            <li key={r.id}>
                              <button
                                type="button"
                                data-testid={`archive-item-${date}-${i}`}
                                onClick={() => {
                                  sound.tear();
                                  setActive(r);
                                }}
                                className="flex w-full items-center gap-3 px-3 py-2 text-left"
                                style={{
                                  background: "#EDE6D6",
                                  backgroundImage: CRUMPLE_BG,
                                  boxShadow: "0 2px 0 rgba(0,0,0,0.18)",
                                }}
                              >
                                <span className="font-mono text-[9px] uppercase tracking-widest text-[#6B5942]">
                                  {clockTime(r.archivedAt)}
                                </span>
                                <span className="flex-1 truncate font-serif text-[16px] leading-tight text-[#241F19]">
                                  {r.items.map((x) => x.text).join(" · ")}
                                </span>
                                <span className="font-mono text-[9px] text-[#6B5942]">
                                  {done}/{r.items.length}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {active ? (
        <div
          className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/75 p-6"
          data-testid="archive-detail"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActive(null);
          }}
        >
          <div className="w-full max-w-sm">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#C9C2B2]">
                {shortDate(active.date)} · {clockTime(active.archivedAt)}
              </span>
              <button
                type="button"
                onClick={() => setActive(null)}
                data-testid="archive-detail-close"
                aria-label="close sheet"
              >
                <X size={16} className="text-[#8C867A] hover:text-[#FDFBF7]" style={{ transition: "color 150ms ease" }} />
              </button>
            </div>
            <ReceiptPaper dateKey={active.date} items={active.items} mode="script" readOnly />
            <button
              type="button"
              data-testid="archive-reprint"
              onClick={() => {
                const texts = active.items.filter((i) => !i.done).map((i) => i.text);
                setActive(null);
                onClose();
                onReprint(texts);
              }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-md py-3 font-mono text-[10px] font-bold uppercase tracking-[0.25em]"
              style={{ background: "var(--case)", color: "var(--label)", border: "1px solid var(--stroke)" }}
            >
              <Printer size={14} /> reprint unfinished onto today
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
};
