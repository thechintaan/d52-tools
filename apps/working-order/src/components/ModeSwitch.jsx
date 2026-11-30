import { sound } from "../lib/sound";

export const ModeSwitch = ({ mode, onChange }) => {
  const cli = mode === "cli";
  return (
    <div className="flex items-center gap-2">
      <span
        className="font-mono text-[9px] font-bold uppercase tracking-[0.18em]"
        style={{ color: "var(--label)", fontWeight: cli ? 400 : 700 /* full strength for contrast; weight + knob show the mode */ }}
      >
        script
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={cli}
        aria-label="input mode switch"
        data-testid={cli ? "mode-switch-cli" : "mode-switch-script"}
        onClick={() => {
          sound.switchFlip();
          onChange(cli ? "script" : "cli");
        }}
        className="relative h-[26px] w-[52px] rounded-full border border-[#AFA997] bg-[#C8C3B4] shadow-[inset_0_2px_4px_rgba(0,0,0,0.28)]"
      >
        <span
          className="absolute top-[2px] h-[20px] w-[24px] rounded-full border border-[#B9B3A1] bg-gradient-to-b from-[#FFFDF7] to-[#DAD4C4] shadow-[0_2px_3px_rgba(0,0,0,0.35)]"
          style={{
            left: cli ? 25 : 2,
            transition: "left 220ms cubic-bezier(0.34,1.56,0.64,1)",
          }}
        />
      </button>
      <span
        className="font-mono text-[9px] font-bold uppercase tracking-[0.18em]"
        style={{ color: "var(--label)", fontWeight: cli ? 700 : 400 }}
      >
        cli
      </span>
    </div>
  );
};
