import type { ReactNode } from "react";

interface ChamferBoxProps {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  tone?: "hairline" | "system" | "rank" | "warn" | "ok";
}

const TONE_BORDER: Record<NonNullable<ChamferBoxProps["tone"]>, string> = {
  hairline: "bg-hairline-strong",
  system: "bg-system/60",
  rank: "bg-rank/60",
  warn: "bg-warn/60",
  ok: "bg-ok/60",
};

/** Chamfered HUD block: 1px border simulated by a clipped outer layer. */
export function ChamferBox({
  children,
  className = "",
  innerClassName = "",
  tone = "hairline",
}: ChamferBoxProps) {
  return (
    <div className={`chamfer-all p-px ${TONE_BORDER[tone]} ${className}`}>
      <div className={`chamfer-all h-full w-full bg-panel ${innerClassName}`}>{children}</div>
    </div>
  );
}
