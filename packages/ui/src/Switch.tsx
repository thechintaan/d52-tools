import { cn } from "./cn";

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cn("relative h-[18px] w-8 flex-none border transition-colors duration-150",
        checked ? "border-accent bg-accent" : "border-line bg-transparent")}>
      <span className={cn("absolute top-[2px] h-3 w-3 transition-[left,background] duration-200 ease-out",
        checked ? "left-4 bg-accent-foreground" : "left-[2px] bg-muted")} />
    </button>
  );
}

/** Label-left, switch-right row. The label describes the "on" state (spec §3.1). */
export function SwitchRow({ label, checked, onChange, className }: { label: string; checked: boolean; onChange: (v: boolean) => void; className?: string }) {
  return (
    <div className={cn("mt-4 flex min-h-9 items-center justify-between gap-3 first:mt-0", className)}>
      <span className="label">{label}</span><Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}
