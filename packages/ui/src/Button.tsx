import type { ButtonHTMLAttributes } from "react";
import { cn } from "./cn";

type Variant = "primary" | "outline" | "ghost";
const base = "inline-flex items-center justify-center gap-2 h-9 mono-ui transition-colors duration-150";
const variants: Record<Variant, string> = {
  primary: "bg-accent text-accent-foreground px-6",
  outline: "border border-line px-3 hover:enabled:bg-surface",
  ghost: "px-3 hover:enabled:bg-surface",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: Variant; icon?: boolean }

/** Primary = Signal fill (one per screen), outline = default, ghost = quiet. `icon` makes a 36×36 square. */
export function Button({ variant = "outline", icon, className, type = "button", ...rest }: ButtonProps) {
  return <button type={type} className={cn(base, variants[variant], icon && "w-9 px-0", className)} {...rest} />;
}
