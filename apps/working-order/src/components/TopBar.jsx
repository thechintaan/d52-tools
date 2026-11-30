import { useState } from "react";
import { Volume2, VolumeX, Layers, CalendarDays, HelpCircle, Settings2, Waves } from "lucide-react";

// D52 Paper / Ink, shared with every D52 tool via "d52.theme". With nothing stored it follows the system.
const currentTheme = () => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "ink" : "paper");
const IconTheme = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" aria-hidden="true">
    <circle cx="7" cy="7" r="5.5" /><path d="M7 1.5a5.5 5.5 0 0 1 0 11z" fill="currentColor" />
  </svg>
);

const Btn = ({ children, onClick, label, testid, badge }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    data-testid={testid}
    onClick={onClick}
    className="relative flex h-9 w-9 items-center justify-center border border-[color:var(--d52-line)] text-[color:var(--d52-fg)] hover:bg-[color:var(--d52-surface)]"
    style={{ transition: "color 160ms ease, border-color 160ms ease" }}
  >
    {children}
    {badge ? (
      <span
        className="absolute -right-1.5 -top-1.5 flex h-[16px] min-w-[16px] items-center justify-center px-1 text-[10px] font-medium"
        style={{ background: "var(--d52-accent)", color: "var(--d52-accent-fg)", fontFamily: "var(--font-mono)" }}
      >
        {badge}
      </span>
    ) : null}
  </button>
);

export const TopBar = ({
  sound,
  onSound,
  reducedMotion,
  onMotion,
  backlogCount,
  onBacklog,
  onCalendar,
  onSettings,
  onHelp,
}) => {
  const [theme, setTheme] = useState(currentTheme);
  const toggleTheme = () => {
    const t = theme === "ink" ? "paper" : "ink";
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("d52.theme", t); } catch { /* storage unavailable */ }
    setTheme(t);
  };
  return (
  <header className="sticky top-6 z-40 -mx-4 mb-8 px-4 py-3" data-testid="top-bar">
    <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-end gap-2">
      <div className="mr-auto flex basis-full items-center gap-3 pb-2 sm:basis-auto sm:pb-0">
        <span className="whitespace-nowrap px-1.5 py-0.5 text-[16px] font-bold tracking-[-0.03em]" style={{ background: "var(--d52-accent)", color: "var(--d52-accent-fg)", fontFamily: "var(--font-display)" }}>
          Working Order
        </span>
        <span className="hidden text-[11px] uppercase tracking-[0.04em] text-[color:var(--d52-muted)] sm:inline" style={{ fontFamily: "var(--font-mono)" }}>Tool 04</span>
      </div>
      <Btn testid="backlog-toggle-button" label="backlog" onClick={onBacklog} badge={backlogCount || null}>
        <Layers size={14} />
      </Btn>
      <Btn testid="calendar-wall-toggle-button" label="calendar" onClick={onCalendar}>
        <CalendarDays size={14} />
      </Btn>
      <Btn testid="sound-mute-toggle" label={sound ? "mute" : "unmute"} onClick={onSound}>
        {sound ? <Volume2 size={14} /> : <VolumeX size={14} />}
      </Btn>
      <Btn
        testid="reduced-motion-toggle"
        label={`motion ${reducedMotion ? "off" : "on"}`}
        onClick={onMotion}
      >
        <Waves size={14} style={{ opacity: reducedMotion ? 0.35 : 1 }} />
      </Btn>
      <Btn testid="settings-button" label="settings" onClick={onSettings}>
        <Settings2 size={14} />
      </Btn>
      <Btn testid="help-button" label="help" onClick={onHelp}>
        <HelpCircle size={14} />
      </Btn>
      <Btn testid="theme-toggle" label={`switch to ${theme === "ink" ? "paper" : "ink"}`} onClick={toggleTheme}>
        <IconTheme />
      </Btn>
    </div>
  </header>
  );
};
