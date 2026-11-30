import { Volume2, VolumeX, Layers, CalendarDays, HelpCircle, Settings2, Waves } from "lucide-react";

const Btn = ({ children, onClick, label, testid, badge }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    data-testid={testid}
    onClick={onClick}
    className="relative flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-[#B6B0A2] hover:border-white/25 hover:text-white"
    style={{ transition: "color 160ms ease, border-color 160ms ease" }}
  >
    {children}
    {badge ? (
      <span
        className="absolute -right-1 -top-1 flex h-[15px] min-w-[15px] items-center justify-center rounded-full px-1 font-mono text-[8px] font-bold text-white"
        style={{ background: "var(--accent)" }}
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
}) => (
  <header className="sticky top-0 z-40 -mx-4 mb-8 px-4 py-3" data-testid="top-bar">
    <div className="mx-auto flex max-w-md items-center justify-end gap-2">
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
    </div>
  </header>
);
