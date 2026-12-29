import type { ReactNode } from "react";

interface PanelProps {
  children: ReactNode;
  className?: string;
  title?: string;
  kicker?: string;
  accent?: "system" | "rank" | "warn" | "ok" | "none";
  right?: ReactNode;
  as?: "section" | "div" | "article";
  padded?: boolean;
}

const ACCENT_BAR: Record<NonNullable<PanelProps["accent"]>, string> = {
  system: "bg-system",
  rank: "bg-rank",
  warn: "bg-warn",
  ok: "bg-ok",
  none: "bg-hairline-strong",
};

/** Sharp-edged HUD section with hairline border and optional header strip. */
export function Panel({
  children,
  className = "",
  title,
  kicker,
  accent = "system",
  right,
  as: Tag = "section",
  padded = true,
}: PanelProps) {
  return (
    <Tag
      className={`relative rounded-[3px] border border-hairline bg-panel ${className}`}
    >
      {(title || kicker || right) && (
        <header className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className={`h-4 w-[3px] shrink-0 ${ACCENT_BAR[accent]}`} aria-hidden />
            <div className="min-w-0">
              {kicker && <div className="hud-label text-faint">{kicker}</div>}
              {title && (
                <h2 className="hud-title text-[15px] text-fg sm:text-base">{title}</h2>
              )}
            </div>
          </div>
          {right && <div className="flex shrink-0 items-center gap-2">{right}</div>}
        </header>
      )}
      <div className={padded ? "p-4 sm:p-5" : ""}>{children}</div>
    </Tag>
  );
}
