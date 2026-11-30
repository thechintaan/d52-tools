import type { ReactNode } from "react";

/** Control card: index + title → helper (max two lines) → seam → controls (spec §3). */
export function Card({ index, title, helper, children }: { index: string; title: string; helper?: [string, string?]; children: ReactNode }) {
  return (
    <section className="border border-line bg-surface p-4" aria-labelledby={`card-${index}`}>
      <div className="flex items-baseline gap-2">
        <span className="mono-ui text-index">{index}</span>
        <h3 id={`card-${index}`} className="text-[15px] font-semibold tracking-[-0.02em]">{title}</h3>
      </div>
      {helper && <p className="mt-1 text-xs leading-normal text-muted">{helper[0]}{helper[1] && <><br />{helper[1]}</>}</p>}
      <div className="my-4 h-px bg-line" />
      {children}
    </section>
  );
}

export function Note({ children, error }: { children: ReactNode; error?: boolean }) {
  return <p className={error ? "mono-ui mt-3 text-foreground before:text-accent before:content-['■_']" : "label mt-3"}>{children}</p>;
}
