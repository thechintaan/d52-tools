import type { SelectHTMLAttributes } from "react";
import { cn } from "./cn";

export function Select({ className, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn("h-9 appearance-none border border-line bg-canvas px-3 mono-ui text-foreground", className)} {...rest} />;
}
