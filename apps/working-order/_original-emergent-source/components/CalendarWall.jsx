import { useMemo, useState } from "react";
import { X, ChevronLeft, ChevronRight, Printer } from "lucide-react";
import { ReceiptPaper } from "./ReceiptPaper";
import { dayKey, prettyDate, clockTime } from "../lib/dates";
import { sound } from "../lib/sound";

const MONTHS = [
  "JANUARY",
  "FEBRUARY",
  "MARCH",
  "APRIL",
  "MAY",
  "JUNE",
  "JULY",
  "AUGUST",
  "SEPTEMBER",
  "OCTOBER",
  "NOVEMBER",
  "DECEMBER",
];
const DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

const KRAFT = "#C8A16B";
const KRAFT_DARK = "#A8814B";
const BOARD_INK = "#2A211A";
const RED = "#D8402C";

export const CalendarWall = ({ open, onClose, byDate, mode, onReprint }) => {
  const now = new Date();
  const [view, setView] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [activeDate, setActiveDate] = useState(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const markedDates = useMemo(() => Object.keys(byDate).sort(), [byDate]);

  if (!open) return null;

  const first = new Date(view.y, view.m, 1);
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < first.getDay(); i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const shift = (delta) => {
    sound.drawer();
    setView((v) => {
      const d = new Date(v.y, v.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  };

  const totalSheets = markedDates.reduce((n, d) => n + byDate[d].length, 0);
  const dayReceipts = activeDate ? byDate[activeDate] || [] : [];
  const sheet = dayReceipts[Math.min(activeIdx, dayReceipts.length - 1)];
  const todayK = dayKey();

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#111010]/95 px-4 py-8" data-testid="calendar-wall">
      <div className="mx-auto w-full max-w-2xl">
        <div
          className="relative rounded-[4px] px-5 pb-5 pt-4"
          style={{
            background: KRAFT,
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='90'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='90' height='90' filter='url(%23n)' opacity='0.12'/%3E%3C/svg%3E\")",
            boxShadow: "0 30px 60px -20px rgba(0,0,0,0.8)",
          }}
        >
          <span
            className="absolute left-1/2 top-[9px] h-[9px] w-[9px] -translate-x-1/2 rounded-full"
            style={{ background: "#8F6C3C", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.6)" }}
          />

          <div
            className="flex items-center justify-between border-b pb-2 pt-3 font-sans text-[10px] font-bold uppercase tracking-[0.1em]"
            style={{ borderColor: KRAFT_DARK, color: BOARD_INK }}
          >
            <span data-testid="wall-total-sheets">{totalSheets} receipts filed</span>
            <button type="button" onClick={onClose} data-testid="calendar-close" aria-label="close calendar">
              <X size={16} style={{ color: BOARD_INK }} />
            </button>
          </div>

          <div className="pt-4 text-center">
            <p className="font-sans text-[15px] font-extrabold uppercase tracking-[0.28em]" style={{ color: BOARD_INK }}>
              working order
            </p>
            <div className="mt-1 flex items-end justify-center gap-4">
              <button
                type="button"
                data-testid="wall-month-prev"
                onClick={() => shift(-1)}
                aria-label="previous month"
                className="mb-3 flex items-center font-sans text-[13px] font-bold uppercase"
                style={{ color: RED }}
              >
                <ChevronLeft size={18} />
                {MONTHS[(view.m + 11) % 12].slice(0, 3)}
              </button>
              <h2
                className="font-sans text-[54px] font-extrabold leading-none tracking-[-0.02em]"
                style={{ color: RED }}
                data-testid="wall-year"
              >
                {view.y}
              </h2>
              <button
                type="button"
                data-testid="wall-month-next"
                onClick={() => shift(1)}
                aria-label="next month"
                className="mb-3 flex items-center font-sans text-[13px] font-bold uppercase"
                style={{ color: RED }}
              >
                {MONTHS[(view.m + 1) % 12].slice(0, 3)}
                <ChevronRight size={18} />
              </button>
            </div>
            <p className="mt-1 font-sans text-[13px] font-bold uppercase tracking-[0.06em]" style={{ color: BOARD_INK }}>
              daily receipt archive
            </p>
          </div>

          <div
            className="my-3 flex items-stretch gap-3 border-y py-2 font-sans text-[9px] font-bold uppercase leading-tight"
            style={{ borderColor: KRAFT_DARK, color: BOARD_INK }}
          >
            <span className="w-[74px] border-r pr-3" style={{ borderColor: KRAFT_DARK }}>
              simple,
              <br />
              tear-off design
            </span>
            <span className="flex-1 self-center text-center">
              Built to last for days and days of unglamorous service.
              <br />
              No maintenance or special tools required.
            </span>
            <span className="w-[74px] border-l pl-3 text-right" style={{ borderColor: KRAFT_DARK }}>
              built using
              <br />
              plain paper
            </span>
          </div>

          <div className="bg-[#F7F5EF] px-3 pb-3 pt-3" style={{ boxShadow: "inset 0 1px 4px rgba(0,0,0,0.18)" }}>
            <div className="flex items-baseline justify-between px-1">
              <span className="font-sans text-[13px] font-bold" style={{ color: RED }}>
                {view.y}
              </span>
              <h3
                className="font-sans text-[26px] font-extrabold uppercase leading-none"
                style={{ color: RED }}
                data-testid="wall-month-label"
              >
                {MONTHS[view.m]}
              </h3>
              <span className="font-sans text-[13px] font-bold" style={{ color: RED }}>
                {view.y}
              </span>
            </div>

            <div className="mt-2 grid grid-cols-7 border-b" style={{ borderColor: RED }}>
              {DOW.map((d) => (
                <span key={d} className="pb-1 text-center font-sans text-[10px] font-bold" style={{ color: BOARD_INK }}>
                  {d}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {cells.map((d, i) => {
                if (!d) return <span key={`e${i}`} className="h-[60px] border-b border-r border-[#E2DDCD]" />;
                const key = `${view.y}-${`${view.m + 1}`.padStart(2, "0")}-${`${d}`.padStart(2, "0")}`;
                const recs = byDate[key];
                const count = recs ? recs.length : 0;
                const idx = markedDates.indexOf(key);
                const isToday = key === todayK;
                const weekend = i % 7 === 0 || i % 7 === 6;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={!count}
                    data-testid={count ? `wall-receipt-${idx}` : `wall-day-${d}`}
                    data-receipt-count={count}
                    onClick={() => {
                      if (!count) return;
                      sound.drawer();
                      setActiveDate(key);
                      setActiveIdx(0);
                    }}
                    className="relative h-[60px] border-b border-r border-[#E2DDCD] px-1 pt-1 text-left"
                    style={{ background: weekend ? "#EDEAE0" : "transparent", cursor: count ? "pointer" : "default" }}
                  >
                    <span
                      className="font-sans text-[17px] font-bold leading-none"
                      style={{ color: weekend || isToday ? RED : BOARD_INK }}
                    >
                      {d}
                    </span>
                    {isToday ? (
                      <span className="ml-1 font-sans text-[7px] font-bold uppercase" style={{ color: RED }}>
                        today
                      </span>
                    ) : null}
                    {count ? (
                      <span className="absolute bottom-[5px] left-1 right-1 flex items-end gap-[3px]">
                        {Array.from({ length: Math.min(count, 4) }).map((_, k) => (
                          <span
                            key={k}
                            className="block h-[13px] w-[6px] rounded-[1px]"
                            style={{
                              background: "#FCFAF4",
                              border: `1px solid ${BOARD_INK}`,
                              transform: `rotate(${k % 2 ? 3 : -3}deg)`,
                            }}
                          />
                        ))}
                        <span className="ml-auto font-mono text-[9px] font-bold" style={{ color: RED }}>
                          ×{count}
                        </span>
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div
              className="mt-2 flex items-center justify-between px-1 font-sans text-[8px] font-bold uppercase"
              style={{ color: BOARD_INK }}
            >
              <span>wo-01</span>
              <span>tap a marked day to read its receipts</span>
              <span>
                {`${view.m + 1}`.padStart(2, "0")}/{`${view.y}`.slice(2)}
              </span>
            </div>
          </div>

          <p className="pt-3 text-center font-sans text-[11px] font-bold uppercase italic" style={{ color: RED }}>
            unfinished business rolls to the backlog — nothing is lost
          </p>
        </div>
      </div>

      {sheet ? (
        <div
          className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/75 p-6"
          data-testid="wall-detail"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveDate(null);
          }}
        >
          <div className="w-full max-w-sm">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#C9C2B2]">
                {prettyDate(activeDate)} · {dayReceipts.length} sheet{dayReceipts.length === 1 ? "" : "s"}
              </span>
              <button
                type="button"
                onClick={() => setActiveDate(null)}
                data-testid="wall-detail-close"
                aria-label="close receipt"
              >
                <X size={16} className="text-[#8C867A] hover:text-[#FDFBF7]" style={{ transition: "color 150ms ease" }} />
              </button>
            </div>

            {dayReceipts.length > 1 ? (
              <div className="mb-3 flex flex-wrap gap-1">
                {dayReceipts.map((r, i) => (
                  <button
                    key={r.id}
                    type="button"
                    data-testid={`wall-sheet-tab-${i}`}
                    onClick={() => setActiveIdx(i)}
                    className="px-2 py-1 font-mono text-[9px] uppercase tracking-[0.16em]"
                    style={{
                      border: `1px solid ${i === activeIdx ? RED : "rgba(255,255,255,0.2)"}`,
                      color: i === activeIdx ? "#FDFBF7" : "#9A9488",
                    }}
                  >
                    {clockTime(r.printedAt)} · {r.items.filter((x) => x.done).length}/{r.items.length}
                  </button>
                ))}
              </div>
            ) : null}

            <ReceiptPaper dateKey={activeDate} items={sheet.items} mode={mode} readOnly />

            <button
              type="button"
              data-testid="wall-reprint"
              onClick={() => {
                const texts = sheet.items.filter((i) => !i.done).map((i) => i.text);
                setActiveDate(null);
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
    </div>
  );
};
