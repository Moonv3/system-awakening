import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "ghost" | "outline" | "success" | "warning" | "danger";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const VARIANT: Record<Variant, string> = {
  primary:
    "bg-system text-canvas hover:bg-sky-300 active:bg-sky-400 border border-transparent font-semibold",
  ghost: "bg-transparent text-muted hover:text-fg hover:bg-active border border-transparent",
  outline:
    "bg-transparent text-fg hover:bg-active border border-hairline-strong hover:border-slate-400/50",
  success: "bg-ok/15 text-ok border border-ok/40 hover:bg-ok/25",
  warning: "bg-warn/15 text-warn border border-warn/40 hover:bg-warn/25",
  danger: "bg-transparent text-danger/90 border border-danger/30 hover:bg-danger/10",
};

const SIZE: Record<Size, string> = {
  sm: "h-7 px-2.5 text-[11px] gap-1.5",
  md: "h-9 px-3.5 text-xs gap-2",
  lg: "h-11 px-5 text-sm gap-2",
};

export function Button({
  variant = "outline",
  size = "md",
  className = "",
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-md font-display uppercase tracking-[0.1em] transition-colors duration-150 disabled:opacity-40 disabled:pointer-events-none ${VARIANT[variant]} ${SIZE[size]} ${className}`}
      {...rest}
    />
  );
}
