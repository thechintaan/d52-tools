import type { ReactNode } from "react";
import { cn } from "./cn";

export interface ChipOption<V extends string | number> { value: V; label: ReactNode; icon?: ReactNode; title?: string }

/** One toggle chip. Selected = inverted (foreground fill), never Signal — Signal is reserved for the primary action. */
export function Chip({ pressed, onClick, children, icon, title }: { pressed: boolean; onClick: () => void; children: ReactNode; icon?: ReactNode; title?: string }) {
  return (
    <button type="button" aria-pressed={pressed} title={title} onClick={onClick}
      className={cn("inline-flex h-7 min-w-9 items-center justify-center gap-1.5 border px-2 mono-ui transition-colors duration-150",
        pressed ? "border-foreground bg-foreground text-background" : "border-line text-muted hover:text-foreground")}>
      {icon}{children}
    </button>
  );
}

/** A labelled, wrapping group of chips with single selection. */
export function ChipGroup<V extends string | number>({ label, options, value, onChange }: { label: string; options: ChipOption<V>[]; value: V; onChange: (v: V) => void }) {
  return (
    <Group label={label}>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map(o => <Chip key={String(o.value)} pressed={o.value === value} onClick={() => o.value !== value && onChange(o.value)} icon={o.icon} title={o.title}>{o.label}</Chip>)}
      </div>
    </Group>
  );
}

/** Label-above layout for chip groups and inputs (spec §3: two layouts only). */
export function Group({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return <div className={cn("mt-4 first:mt-0", className)}><span className="label mb-2 block">{label}</span>{children}</div>;
}
