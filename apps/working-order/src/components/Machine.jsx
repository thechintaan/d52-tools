import { useEffect, useMemo, useRef, useState } from "react";
import { Archive, Zap } from "lucide-react";
import { ModeSwitch } from "./ModeSwitch";
import { TerminalScreen } from "./TerminalScreen";
import { ReceiptPaper } from "./ReceiptPaper";
import { BacklogDrawer } from "./BacklogDrawer";
import { CalendarWall } from "./CalendarWall";
import { ArchiveBox } from "./ArchiveBox";
import { SettingsPanel } from "./SettingsPanel";
import { TopBar } from "./TopBar";
import { Chrome, Crosshairs } from "./Chrome";
import { prettyDate } from "../lib/dates";
import { useMachine } from "../hooks/useMachine";
import { parseCommand, HELP_LINES } from "../lib/commands";
import { sound, setMuted } from "../lib/sound";
import { themeById, paperVars } from "../lib/themes";

const qid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const CRUMPLE_MS = 560;

export default function Machine() {
  const m = useMachine();
  const [draft, setDraft] = useState("");
  const [queue, setQueue] = useState([]);
  const [notice, setNotice] = useState("");
  const [printing, setPrinting] = useState(false);
  const [crumpling, setCrumpling] = useState(false);
  const [thump, setThump] = useState(false);
  const [reveal, setReveal] = useState(null);
  const [stagger, setStagger] = useState(260);
  const [showBacklog, setShowBacklog] = useState(false);
  const [showWall, setShowWall] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [nowTs, setNowTs] = useState(Date.now());
  const inputRef = useRef(null);

  const mode = m.settings.mode;
  const reducedMotion = m.settings.reducedMotion;
  const theme = themeById(m.settings.theme);

  useEffect(() => setMuted(!m.settings.sound), [m.settings.sound]);

  useEffect(() => {
    const t = window.setInterval(() => setNowTs(Date.now()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (m.ready && m.rollNotice > 0) {
      setNotice(`${m.rollNotice} unfinished item${m.rollNotice === 1 ? "" : "s"} rolled into backlog`);
    }
  }, [m.ready, m.rollNotice]);

  useEffect(() => {
    if (m.ready) inputRef.current?.focus();
  }, [m.ready]);

  const say = (msg) => {
    setNotice(msg);
    window.clearTimeout(say._t);
    say._t = window.setTimeout(() => setNotice(""), 4200);
  };

  const bumpBox = () => {
    setThump(true);
    window.setTimeout(() => setThump(false), 460);
  };

  const commitPrint = (texts) => {
    const st = texts.length + m.items.length > 8 ? 120 : 260;
    setStagger(st);
    sound.print(Math.min(texts.length + 2, 8));
    setReveal(0);
    setPrinting(true);
    m.printLines(texts);
    setQueue([]);
    setDraft("");
    const dur = reducedMotion ? 80 : 420 + Math.min(texts.length + m.items.length, 14) * st;
    window.setTimeout(() => setPrinting(false), dur);
    window.setTimeout(() => setReveal(null), dur + 400);
    inputRef.current?.focus();
  };

  const doPrint = (lines) => {
    const texts = (lines && lines.length ? lines : queue.map((q) => q.text)).filter(Boolean);
    if (!texts.length) {
      say("nothing queued — type something first");
      return;
    }
    sound.unlock();
    say(`printing a fresh copy · ${texts.length} new line${texts.length === 1 ? "" : "s"}`);
    if (m.items.length && !reducedMotion) {
      sound.crumple();
      setCrumpling(true);
      window.setTimeout(() => {
        setCrumpling(false);
        bumpBox();
        commitPrint(texts);
      }, CRUMPLE_MS);
      return;
    }
    if (m.items.length) bumpBox();
    commitPrint(texts);
  };

  const handleArchive = () => {
    if (!m.items.length) {
      say("nothing on the spike to archive");
      return;
    }
    sound.unlock();
    sound.crumple();
    const finish = () => {
      const n = m.archiveLive();
      bumpBox();
      say(n ? `crumpled · ${n} unfinished to backlog` : "crumpled · all done, nice");
    };
    if (reducedMotion) {
      finish();
      return;
    }
    setCrumpling(true);
    window.setTimeout(() => {
      setCrumpling(false);
      finish();
    }, CRUMPLE_MS);
  };

  const runCommand = (cmd, raw) => {
    switch (cmd.kind) {
      case "open-backlog":
        sound.drawer();
        setShowBacklog(true);
        return true;
      case "open-calendar":
        sound.drawer();
        setShowWall(true);
        return true;
      case "help":
        setShowHelp(true);
        return true;
      case "clear-queue":
        setQueue([]);
        say("queue cleared");
        return true;
      case "print":
        doPrint();
        return true;
      case "print-backlog": {
        if (!m.backlog.length) {
          say("backlog is empty");
          return true;
        }
        setQueue((q) => [...q, ...m.backlog.map((b) => ({ id: qid(), text: b.text }))]);
        m.removeFromBacklog(m.backlog.map((b) => b.id));
        say(`${m.backlog.length} backlog item(s) queued`);
        return true;
      }
      case "move-tomorrow": {
        const n = m.moveUnfinishedToTomorrow();
        say(n ? `${n} item(s) moved to tomorrow` : "nothing left to move");
        return true;
      }
      case "move-project": {
        const n = m.tagProject(cmd.project);
        say(n ? `${n} item(s) tagged #${cmd.project}` : "nothing to tag");
        return true;
      }
      case "tear":
        handleArchive();
        return true;
      case "sound": {
        const off = cmd.arg === "off" || cmd.arg === "mute";
        m.setSettings({ sound: !off });
        say(off ? "sound off" : "sound on");
        return true;
      }
      default:
        if (cmd.fellBack) say(`unknown command — kept "${raw.trim()}" as a task`);
        return false;
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sound.unlock();
      const raw = draft;
      if (!raw.trim()) {
        doPrint();
        return;
      }
      const cmd = parseCommand(raw);
      const handled = runCommand(cmd, raw);
      if (!handled) {
        setQueue((q) => [...q, { id: qid(), text: cmd.text }]);
        sound.enter();
      }
      setDraft("");
      return;
    }
    if (e.key === "Backspace" && !draft && queue.length) {
      setQueue((q) => q.slice(0, -1));
      sound.undo();
      return;
    }
    if (e.key.length === 1) (mode === "cli" ? sound.keyMech : sound.key)();
  };

  const total = m.items.length;
  const done = useMemo(() => m.items.filter((i) => i.done).length, [m.items]);
  const hasReceipt = total > 0;

  return (
    <div
      className="wo-page relative flex min-h-screen w-full flex-col overflow-x-hidden pb-16 pl-10 pr-4 pt-6"
      style={{
        ...theme.vars,
        ...paperVars(m.settings.paper),
        // a copy of the machine colours, so receipts shown inside D52 panels can get them back (.wo-object)
        ...Object.fromEntries(Object.entries({ ...theme.vars, ...paperVars(m.settings.paper) }).map(([k, v]) => ["--wo-" + k.slice(2), v])),
        background: "var(--backdrop)",
        transition: "background 400ms ease",
      }}
      data-testid="machine-screen"
    >
      <div
        className="pointer-events-none fixed inset-0 hidden opacity-[0.05]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      <Chrome
        caption={`Fig. 04 — ${prettyDate(m.today)}`}
        readout={[`${total} items · ${done} crossed`, `${m.backlog.length} in backlog`]}
      />

      <TopBar
        sound={m.settings.sound}
        onSound={() => {
          setMuted(m.settings.sound);
          m.setSettings({ sound: !m.settings.sound });
        }}
        reducedMotion={reducedMotion}
        onMotion={() => m.setSettings({ reducedMotion: !reducedMotion })}
        backlogCount={m.backlog.length}
        onBacklog={() => {
          sound.drawer();
          setShowBacklog(true);
        }}
        onCalendar={() => {
          sound.drawer();
          setShowWall(true);
        }}
        onSettings={() => setShowSettings(true)}
        onHelp={() => setShowHelp(true)}
      />

      <div className={`relative flex flex-1 flex-col ${hasReceipt ? "" : "justify-center pb-16"}`}>
        <div
          className="relative mx-auto w-full max-w-md"
          style={{
            transform: hasReceipt ? "scale(0.95)" : "scale(1)",
            transformOrigin: "top center",
            transition: reducedMotion ? "none" : "transform 600ms cubic-bezier(0.22,1,0.36,1)",
          }}
        >
          <Crosshairs />
          <div
            data-testid="machine-frame"
            className="relative rounded-[22px] px-5 pb-5 pt-4"
            style={{
              background: "var(--case)",
              border: "1px solid var(--stroke)",
              boxShadow:
                "0 26px 50px -18px rgba(0,0,0,0.75), inset 0 2px 0 rgba(255,255,255,0.28), inset 0 -3px 8px rgba(0,0,0,0.14)",
              backgroundImage:
                "repeating-linear-gradient(135deg, rgba(255,255,255,0.10) 0px, rgba(255,255,255,0.10) 1px, transparent 1px, transparent 4px)",
              transition: "background-color 300ms ease, border-color 300ms ease",
            }}
          >
            {["left-2 top-2", "right-2 top-2", "left-2 bottom-2", "right-2 bottom-2"].map((pos) => (
              <span
                key={pos}
                className={`absolute ${pos} h-[7px] w-[7px] rounded-full`}
                style={{ background: "var(--screw)", boxShadow: "inset 0 1px 1px rgba(0,0,0,0.4)" }}
              />
            ))}

            <div className="mb-3 flex items-center justify-center gap-2 pt-1" data-testid="machine-nameplate">
              <span
                className="h-[6px] w-[6px] rounded-full"
                style={{ background: "#22C55E", boxShadow: "0 0 7px rgba(34,197,94,0.8)" }}
                data-testid="power-led"
              />
              <span
                className="font-sans text-[12px] font-extrabold uppercase tracking-[0.34em]"
                style={{ color: "var(--label)", textShadow: "0 1px 0 rgba(255,255,255,0.35)" }}
              >
                working order
              </span>
            </div>

            <TerminalScreen
              mode={mode}
              value={draft}
              onChange={setDraft}
              onKeyDown={onKeyDown}
              queue={queue}
              onRemoveQueued={(id) => setQueue((q) => q.filter((x) => x.id !== id))}
              notice={notice}
              inputRef={inputRef}
            />

            <div className="mt-4 flex items-center gap-3">
              <div
                className="flex h-[52px] items-center rounded-[12px] px-3"
                style={{ background: "var(--case-2)", border: "1px solid var(--stroke)" }}
              >
                <ModeSwitch
                  mode={mode}
                  onChange={(next) => {
                    m.setSettings({ mode: next });
                    inputRef.current?.focus();
                  }}
                />
              </div>
              <button
                type="button"
                data-testid="print-button"
                onClick={() => doPrint()}
                disabled={printing || crumpling}
                className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-[12px] font-mono text-[11px] font-bold uppercase tracking-[0.3em] active:translate-y-[2px] disabled:opacity-70"
                style={{
                  background: "var(--accent)",
                  color: "var(--accent-ink)",
                  border: "1px solid var(--accent-dark)",
                  boxShadow: "0 5px 0 var(--accent-dark), inset 0 1px 0 rgba(255,255,255,0.3)",
                  transition: "transform 90ms ease, background-color 140ms ease, opacity 200ms ease",
                }}
              >
                <Zap size={14} /> {printing || crumpling ? "printing…" : "print"}
              </button>
            </div>
          </div>

          <div className="relative z-10 mx-auto -mt-[2px] w-[calc(100%-18px)]">
            <div
              className="h-[16px] rounded-b-[10px]"
              style={{
                background: "var(--case)",
                borderLeft: "1px solid var(--stroke)",
                borderRight: "1px solid var(--stroke)",
                borderBottom: "1px solid var(--stroke)",
                boxShadow: "0 8px 14px -8px rgba(0,0,0,0.6)",
              }}
            >
              <div
                className="mx-auto h-[7px] w-[calc(100%-26px)] rounded-b-[3px] bg-[#26241F]"
                style={{ boxShadow: "inset 0 3px 5px rgba(0,0,0,0.9)" }}
                data-testid="printer-slot"
              />
            </div>
          </div>
        </div>

        <div
          className={`flex flex-col items-center justify-center ${hasReceipt || crumpling ? "flex-1" : "flex-none"}`}
          data-testid="receipt-area"
        >
          {!hasReceipt && !crumpling ? (
            <div
              className="mx-auto mt-7 w-full max-w-md border border-dashed px-5 py-10 text-center"
              style={{ borderColor: "var(--d52-line)" }}
              data-testid="empty-state"
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.04em] text-[color:var(--d52-muted)]" style={{ fontFamily: "var(--font-mono)" }}>machine loaded</p>
              <p className="mt-3 text-[27px] font-semibold leading-tight tracking-[-0.02em] text-[color:var(--d52-fg)]" style={{ fontFamily: "var(--font-display)" }}>
                type a task, hit print<span className="blink">.</span>
              </p>
            </div>
          ) : (
            <>
              <div
                className="w-full max-w-[380px]"
                data-testid="receipt-sheet"
                data-printing={printing ? "true" : "false"}
                data-crumpling={crumpling ? "true" : "false"}
                style={{
                  marginTop: printing ? 2 : 34,
                  transform: printing ? "rotate(0deg)" : "rotate(-0.5deg)",
                  filter: printing ? "none" : "drop-shadow(0 22px 26px rgba(0,0,0,0.55))",
                  animation: crumpling ? `crumple ${CRUMPLE_MS}ms cubic-bezier(0.5,0,0.75,0) forwards` : undefined,
                  transition: reducedMotion
                    ? "none"
                    : "margin-top 700ms cubic-bezier(0.22,1,0.36,1), transform 700ms cubic-bezier(0.22,1,0.36,1)",
                }}
              >
                <div
                  className="max-h-[64vh] overflow-y-auto"
                  style={{
                    animation:
                      reducedMotion || !printing
                        ? undefined
                        : `feed ${420 + Math.max(1, total) * 40}ms cubic-bezier(0.22,1,0.36,1)`,
                  }}
                >
                  <ReceiptPaper
                    dateKey={m.today}
                    items={m.items}
                    mode={mode}
                    reducedMotion={reducedMotion}
                    revealFrom={reveal}
                    stagger={stagger}
                    nowTs={nowTs}
                    onToggle={m.toggleItem}
                    onEdit={m.editItem}
                    onRemove={m.removeItem}
                  />
                </div>
              </div>

              {hasReceipt && !crumpling ? (
                <button
                  type="button"
                  data-testid="clear-receipt-button"
                  onClick={handleArchive}
                  className="mt-6 flex items-center gap-2 text-[11px] uppercase tracking-[0.04em] text-[color:var(--d52-muted)] hover:text-[color:var(--d52-fg)]"
                  style={{ transition: "color 160ms ease", fontFamily: "var(--font-mono)" }}
                >
                  <Archive size={12} /> archive sheet · {done}/{total} crossed
                </button>
              ) : null}
            </>
          )}
        </div>
      </div>

      <ArchiveBox
        archive={m.archive}
        open={showArchive}
        thump={thump}
        onOpen={() => setShowArchive(true)}
        onClose={() => setShowArchive(false)}
        onReprint={(texts) => {
          if (texts.length) doPrint(texts);
          else say("that sheet was fully crossed off");
        }}
      />

      <SettingsPanel
        open={showSettings}
        onClose={() => setShowSettings(false)}
        settings={m.settings}
        onChange={(patch) => {
          sound.switchFlip();
          m.setSettings(patch);
        }}
      />

      {showHelp ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-6" data-testid="help-panel">
          <div className="d52-ui d52-panel w-full max-w-sm p-5">
            <p className="mb-3 font-sans text-[15px] font-semibold tracking-[-0.02em]">
              how the machine works
            </p>
            {HELP_LINES.map((l) => (
              <p key={l} className="font-mono text-[11px] leading-relaxed" style={{ color: "var(--faded)" }}>
                {l}
              </p>
            ))}
            <button
              type="button"
              data-testid="help-close"
              onClick={() => setShowHelp(false)}
              className="mt-4 w-full py-2 font-mono text-[10px] uppercase tracking-[0.25em]"
              style={{ border: "1px solid var(--rule)", transition: "background-color 150ms ease" }}
            >
              got it
            </button>
          </div>
        </div>
      ) : null}

      <BacklogDrawer
        open={showBacklog}
        onClose={() => setShowBacklog(false)}
        backlog={m.backlog}
        onPrint={(entries) => {
          setShowBacklog(false);
          doPrint(entries.map((e) => e.text));
          m.removeFromBacklog(entries.map((e) => e.id));
        }}
        onRemove={m.removeFromBacklog}
      />

      <CalendarWall
        open={showWall}
        onClose={() => setShowWall(false)}
        byDate={m.byDate}
        mode={mode}
        onReprint={(texts) => {
          if (texts.length) doPrint(texts);
          else say("nothing unfinished on that day");
        }}
      />
    </div>
  );
}
